import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Form, type FormInstance } from "antd";
import dayjs from "dayjs";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { LoadForm } from "@/components/loads/form/LoadForm";

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const renderWithQuery = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);

vi.mock("@/components/forms/EntityPicker", () => ({
  EntityPicker: ({ resource, value, onChange }: { resource: string; value?: string; onChange?: (next: string) => void }) => (
    <input data-testid={`picker-${resource}`} value={value ?? ""} onChange={(event) => onChange?.(event.target.value)} />
  ),
}));
vi.mock("@/hooks/loads/useLoadQuote", () => ({
  useLoadQuote: () => ({ status: "incomplete", quote: null, previousQuote: null, missing: ["customer"], error: null, retry: vi.fn() }),
}));
vi.mock("@/hooks/useRouteEstimate", () => ({ useRouteEstimate: () => ({ estimate: null, isLoading: false, isError: false }) }));
vi.mock("@/components/loads/LoadCustomerCard", () => ({ LoadCustomerCard: () => null }));
vi.mock("@/components/loads/form/LoadReviewSummary", () => ({ LoadReviewSummary: () => <div data-testid="review" /> }));
vi.mock("@/components/forms/AddressCoordinateAutofill", () => ({ AddressCoordinateAutofill: () => null }));
vi.mock("@refinedev/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@refinedev/core")>()),
  useCan: () => ({ data: { can: false } }),
}));

const holder: { form?: FormInstance } = {};
function Harness({ isModal = false, onFinish }: { isModal?: boolean; onFinish?: (values: Record<string, unknown>) => void }) {
  const [form] = Form.useForm();
  useEffect(() => {
    holder.form = form;
  }, [form]);
  return <LoadForm form={form} isModal={isModal} onFinish={onFinish} saveButtonProps={{ children: "Tạo đơn hàng" }} />;
}

const validStepOne = {
  name: "Lô HCM - Hà Nội",
  customerId: "11111111-1111-1111-1111-111111111111",
  originAddressLine1: "25 Nguyễn Văn Linh",
  originAddressCity: "Hồ Chí Minh",
  originAddressState: "Hồ Chí Minh",
  originAddressZipCode: "700000",
  originLocationLatitude: 10.7769,
  originLocationLongitude: 106.7009,
  requestedPickupDate: dayjs("2026-12-20T08:00:00"),
  destinationAddressLine1: "100 Bạch Đằng",
  destinationAddressCity: "Hà Nội",
  destinationAddressState: "Hà Nội",
  destinationAddressZipCode: "100000",
  destinationLocationLatitude: 21.0285,
  destinationLocationLongitude: 105.8542,
  requestedDeliveryDate: dayjs("2026-12-22T08:00:00"),
};

const isVisible = (testId: string) => screen.getByTestId(testId).style.display !== "none";

describe("LoadForm wizard", () => {
  it("chỉ hiện bước 1 khi mở; mặc định VND và Việt Nam", async () => {
    renderWithQuery(<Harness />);
    expect(screen.getByTestId("load-form-steps")).toBeInTheDocument();
    expect(isVisible("load-step-0")).toBe(true);
    expect(isVisible("load-step-1")).toBe(false);
    expect(isVisible("load-step-2")).toBe(false);
    await waitFor(() => expect(holder.form?.getFieldValue("deliveryCostCurrency")).toBe("VND"));
    expect(holder.form?.getFieldValue("originAddressCountry")).toBe("Việt Nam");
  });

  it("không sang bước sau và không submit khi thiếu khách hàng/địa chỉ", async () => {
    const onFinish = vi.fn();
    renderWithQuery(<Harness onFinish={onFinish} />);
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    expect(await screen.findByText("Vui lòng chọn khách hàng")).toBeInTheDocument();
    expect(screen.getAllByText("Vui lòng nhập địa chỉ").length).toBeGreaterThan(0);
    expect(isVisible("load-step-1")).toBe(false);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("chặn ngày giao trước ngày lấy", async () => {
    renderWithQuery(<Harness />);
    await waitFor(() => expect(holder.form).toBeDefined());
    holder.form!.setFieldsValue({ ...validStepOne, requestedDeliveryDate: dayjs("2026-12-19T08:00:00") });
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(holder.form!.getFieldError("requestedDeliveryDate").length).toBeGreaterThan(0));
    expect(isVisible("load-step-1")).toBe(false);
  });

  it("đi qua các bước khi hợp lệ và quay lại được", async () => {
    renderWithQuery(<Harness />);
    await waitFor(() => expect(holder.form).toBeDefined());
    holder.form!.setFieldsValue(validStepOne);
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(isVisible("load-step-1")).toBe(true));
    expect(isVisible("load-step-0")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(isVisible("load-step-2")).toBe(true));
    expect(screen.getByRole("button", { name: "Tạo đơn hàng" })).toBeInTheDocument();
    expect(screen.getByTestId("review")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("load-step-back"));
    await waitFor(() => expect(isVisible("load-step-1")).toBe(true));
  });

  it("không cho xác nhận khi chưa có giá cước hợp lệ", async () => {
    const onFinish = vi.fn();
    renderWithQuery(<Harness onFinish={onFinish} />);
    await waitFor(() => expect(holder.form).toBeDefined());
    holder.form!.setFieldsValue(validStepOne);
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(isVisible("load-step-1")).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(isVisible("load-step-2")).toBe(true));
    const confirm = screen.getByRole("button", { name: "Tạo đơn hàng" });
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 3000 });
    fireEvent.click(confirm);
    expect(await screen.findByText(/Chưa có giá cước hợp lệ/)).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("bấm đúp \"Tiếp tục\" ở bước hàng hóa không tạo Load: nút xác nhận khóa ngắn sau khi vào bước cuối", async () => {
    const onFinish = vi.fn();
    renderWithQuery(<Harness onFinish={onFinish} />);
    await waitFor(() => expect(holder.form).toBeDefined());
    holder.form!.setFieldsValue({ ...validStepOne, deliveryCostAmount: 1000000, deliveryCostCurrency: "VND" });
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(isVisible("load-step-1")).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    await waitFor(() => expect(isVisible("load-step-2")).toBe(true));
    // Cú bấm thứ hai của cú bấm đúp rơi vào nút đã đổi thành "Tạo đơn hàng".
    const confirm = screen.getByRole("button", { name: "Tạo đơn hàng" });
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    fireEvent.submit(confirm.closest("form")!);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(onFinish).not.toHaveBeenCalled();
    await waitFor(() => expect(confirm).toBeEnabled(), { timeout: 3000 });
  });
});

describe("LoadForm hàng hóa", () => {
  const inputOf = (label: string): HTMLInputElement => {
    const item = screen.getAllByText(label)[0].closest(".ant-form-item");
    const input = item?.querySelector("input");
    if (!input) throw new Error(`Không tìm thấy ô nhập của "${label}"`);
    return input as HTMLInputElement;
  };

  it.each([
    ["Tổng trọng lượng", "weightKg"],
    ["Tổng thể tích", "volumeM3"],
  ])("gõ số vào '%s' thì form nhận kiểu number", (label, field) => {
    renderWithQuery(<Harness isModal />);
    fireEvent.change(inputOf(label), { target: { value: "12.5" } });
    expect(holder.form?.getFieldValue(field)).toBe(12.5);
  });

  it("không nhận trọng lượng bằng 0, chấp nhận để trống", async () => {
    renderWithQuery(<Harness isModal />);
    fireEvent.change(inputOf("Tổng trọng lượng"), { target: { value: "0" } });
    expect(holder.form!.getFieldValue("weightKg")).not.toBe(0);
    holder.form!.setFieldsValue({ weightKg: 0 });
    await expect(holder.form!.validateFields(["weightKg"])).rejects.toBeTruthy();
    holder.form!.setFieldsValue({ weightKg: null });
    await expect(holder.form!.validateFields(["weightKg"])).resolves.toEqual({ weightKg: null });
  });

  it("hàng nguy hiểm bắt buộc mã UN đúng định dạng", async () => {
    renderWithQuery(<Harness isModal />);
    fireEvent.click(screen.getByRole("switch"));
    const un = await screen.findByPlaceholderText("Ví dụ: UN1203");
    await expect(holder.form!.validateFields(["unNumber"])).rejects.toBeTruthy();
    fireEvent.change(un, { target: { value: "12" } });
    await expect(holder.form!.validateFields(["unNumber"])).rejects.toBeTruthy();
    fireEvent.change(un, { target: { value: "UN1203" } });
    await expect(holder.form!.validateFields(["unNumber"])).resolves.toEqual({ unNumber: "UN1203" });
  });

  it("cự ly (km) và cước chỉ đọc khi đang theo báo giá; setFieldsValue vẫn hiện số", async () => {
    renderWithQuery(<Harness isModal />);
    expect(inputOf("Cự ly vận chuyển")).toHaveAttribute("readonly");
    holder.form?.setFieldsValue({ distanceKm: 99.9 });
    await waitFor(() => expect(inputOf("Cự ly vận chuyển").value).toBe("99,9"));
  });

  it("popup tạo nhanh hiện đủ các nhóm, không có wizard; không cho gán xe hay container", () => {
    renderWithQuery(<Harness isModal />);
    expect(screen.queryByTestId("load-form-steps")).not.toBeInTheDocument();
    expect(screen.getByText("Hàng hóa")).toBeInTheDocument();
    expect(screen.getByText("Cước vận chuyển")).toBeInTheDocument();
    expect(screen.getByText("Nguồn đơn hàng")).toBeInTheDocument();
    expect(screen.queryByText("Xe phân công")).not.toBeInTheDocument();
    expect(screen.queryByText("Container gắn kèm")).not.toBeInTheDocument();
    expect(holder.form!.getFieldsValue()).not.toHaveProperty("assignedTruckId");
  });
});
