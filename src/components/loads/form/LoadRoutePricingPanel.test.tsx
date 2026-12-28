/** Auto pricing: giá chỉ đến từ báo giá máy chủ; đổi đầu vào làm mất hiệu lực giá cũ; sửa tay cần quyền + lý do. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { Form, type FormInstance } from "antd";
import dayjs from "dayjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadRoutePricingPanel } from "@/components/loads/form/LoadRoutePricingPanel";
import type { UseLoadQuoteResult } from "@/hooks/loads/useLoadQuote";
import type { LoadQuote } from "@/types/loads/loadQuote.types";

const quoteState = vi.hoisted(() => ({ current: null as unknown as UseLoadQuoteResult, lastInput: null as unknown }));
const canOverride = vi.hoisted(() => ({ value: false }));

vi.mock("@/hooks/loads/useLoadQuote", () => ({
  useLoadQuote: (input: unknown) => {
    quoteState.lastInput = input;
    return quoteState.current;
  },
}));
vi.mock("@/hooks/routing/useRouteEstimate", () => ({
  useRouteEstimate: () => ({ estimate: { distanceMiles: 100, durationMinutes: 120 }, isLoading: false, isError: false }),
}));
vi.mock("@refinedev/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@refinedev/core")>()),
  useCan: () => ({ data: { can: canOverride.value } }),
}));

const quote: LoadQuote = {
  quoteKind: "ESTIMATE",
  ruleId: "rule-1",
  ruleVersion: 3,
  method: "PER_MILE",
  baseRate: "20000",
  minimumCharge: null,
  maximumCharge: null,
  pricingDate: "2026-12-20",
  route: { provider: "osrm", distanceMeters: "1720500", durationSeconds: 90000, eligibleMiles: "1069.069" },
  lines: [{ componentType: "LINEHAUL", sourceId: "rule-1", description: "Linehaul", unroundedAmount: "21381380", amount: "21381380", currency: "VND" }],
  subtotal: "21381380",
  currency: "VND",
  currencyScale: 0,
  taxAvailability: "NOT_INCLUDED_SEPARATE_POLICY",
  roundingPolicyCode: "RatingPolicyV1",
  roundingPolicyVersion: 1,
  calculatedAt: "2026-12-19T10:00:00Z",
  inputHash: "in-1",
  resultHash: "res-1",
};

const state = (patch: Partial<UseLoadQuoteResult>): UseLoadQuoteResult => ({
  status: "ready",
  quote,
  previousQuote: null,
  missing: [],
  error: null,
  retry: vi.fn(),
  ...patch,
});

const formRef: { current: FormInstance | null } = { current: null };
function Harness({ isEdit, ...saved }: { isEdit?: boolean; deliveryCostAmount?: number; distanceKm?: number }) {
  const [instance] = Form.useForm();
  useEffect(() => { formRef.current = instance; }, [instance]);
  return (
    <Form
      form={instance}
      initialValues={{
        type: "STANDARD",
        customerId: "c-1",
        ...saved,
        requestedPickupDate: dayjs("2026-12-20T08:00:00"),
        originLocationLatitude: 10.7769,
        originLocationLongitude: 106.7009,
        destinationLocationLatitude: 21.0285,
        destinationLocationLongitude: 105.8542,
      }}
    >
      <Form.Item name="destinationAddressLine1">
        <input aria-label="Địa chỉ giao" />
      </Form.Item>
      <LoadRoutePricingPanel form={instance} isEdit={isEdit} onToggleManualOverride={() => undefined} />
    </Form>
  );
}

describe("LoadRoutePricingPanel", () => {
  beforeEach(() => {
    canOverride.value = false;
  });

  it("điền cước và cự ly km từ báo giá máy chủ, gửi đúng đầu vào báo giá", async () => {
    quoteState.current = state({});
    render(<Harness />);
    await waitFor(() => expect(formRef.current!.getFieldValue("deliveryCostAmount")).toBe(21381380));
    expect(formRef.current!.getFieldValue("distanceKm")).toBe(1720.5);
    expect(formRef.current!.getFieldValue("pricingQuote")).toEqual(quote);
    // onFinish chỉ trả field đã đăng ký: báo giá phải có mặt để payload gửi được `pricing`.
    expect(formRef.current!.getFieldsValue()).toHaveProperty("pricingQuote", quote);
    expect(quoteState.lastInput).toMatchObject({
      customerId: "c-1",
      pickupDate: "2026-12-20",
      currency: "VND",
      service: "STANDARD",
      origin: { latitude: 10.7769, longitude: 106.7009 },
    });
    expect(screen.getByTestId("load-quote-total")).toHaveTextContent("21.381.380");
  });

  it("khi sửa: giữ cước và cự ly đã lưu, không xin báo giá, cho tới khi đổi đầu vào", async () => {
    quoteState.current = state({ status: "incomplete", quote: null });
    const view = render(<Harness deliveryCostAmount={9_000_000} distanceKm={1650} isEdit />);
    expect(screen.getByText(/Đang giữ cước đã lưu/)).toBeInTheDocument();
    expect(formRef.current!.getFieldValue("deliveryCostAmount")).toBe(9_000_000);
    expect(formRef.current!.getFieldValue("distanceKm")).toBe(1650);
    expect(quoteState.lastInput).toMatchObject({ customerId: undefined });

    fireEvent.change(screen.getByLabelText("Địa chỉ giao"), { target: { value: "5 Tràng Tiền" } });
    quoteState.current = state({});
    view.rerender(<Harness deliveryCostAmount={9_000_000} distanceKm={1650} isEdit />);
    await waitFor(() => expect(formRef.current!.getFieldValue("deliveryCostAmount")).toBe(21381380));
    expect(formRef.current!.getFieldValue("distanceKm")).toBe(1720.5);
    expect(quoteState.lastInput).toMatchObject({ customerId: "c-1" });
  });

  it("làm mất hiệu lực giá cũ khi đầu vào đổi (stale) — không giữ giá cũ trong ô cước", async () => {
    quoteState.current = state({});
    const view = render(<Harness />);
    await waitFor(() => expect(formRef.current!.getFieldValue("deliveryCostAmount")).toBe(21381380));
    quoteState.current = state({ status: "stale", quote: null, previousQuote: quote });
    view.rerender(<Harness />);
    await waitFor(() => expect(formRef.current!.getFieldValue("deliveryCostAmount")).toBeUndefined());
    expect(formRef.current!.getFieldValue("pricingQuote")).toBeUndefined();
    expect(screen.getByText(/đang tính lại cước/)).toBeInTheDocument();
  });

  it("báo lỗi chưa có bảng giá và cho thử lại; không tự bịa giá", async () => {
    const retry = vi.fn();
    quoteState.current = state({
      status: "error",
      quote: null,
      retry,
      error: { statusCode: 400, code: "RATE_RULE_NOT_FOUND", message: "No rule" } as UseLoadQuoteResult["error"],
    });
    render(<Harness />);
    expect(await screen.findByText(/Chưa có bảng giá áp dụng/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(retry).toHaveBeenCalled();
    expect(formRef.current!.getFieldValue("deliveryCostAmount")).toBeUndefined();
  });

  it("ẩn nút sửa giá tay khi không có quyền RATE_OVERRIDE", () => {
    quoteState.current = state({});
    render(<Harness />);
    expect(screen.queryByRole("button", { name: "Sửa giá tay" })).not.toBeInTheDocument();
  });

  it("có quyền thì sửa giá tay được và bắt buộc nhập lý do", async () => {
    canOverride.value = true;
    quoteState.current = state({});
    function Toggle() {
      const [instance] = Form.useForm();
      useEffect(() => { formRef.current = instance; }, [instance]);
      const [manual, setManual] = [Form.useWatch("__manual", instance) === true, (next: boolean) => instance.setFieldValue("__manual", next)];
      return (
        <Form form={instance} initialValues={{ customerId: "c-1" }}>
          <Form.Item name="__manual" hidden><input /></Form.Item>
          <LoadRoutePricingPanel form={instance} manualOverride={manual} onToggleManualOverride={setManual} />
        </Form>
      );
    }
    render(<Toggle />);
    fireEvent.click(await screen.findByRole("button", { name: "Sửa giá tay" }));
    const reason = await screen.findByLabelText("Lý do sửa giá");
    await expect(formRef.current!.validateFields(["priceOverrideReason"])).rejects.toBeTruthy();
    fireEvent.change(reason, { target: { value: "Giá hợp đồng khung" } });
    await expect(formRef.current!.validateFields(["priceOverrideReason"])).resolves.toBeTruthy();
  });
});
