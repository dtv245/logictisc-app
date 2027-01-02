/** Danh sách quyết toán: lọc trên máy chủ, mở trang chi tiết và tính quyết toán mới. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import { SettlementList } from "@/pages/settlements/SettlementList";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/api/drivers/driver-attendance.api", () => ({ driverAttendanceApi: { getOverview: vi.fn() } }));

const { list, show } = routes.resources.settlements;
const settlement = (id: string, driverName: string, values: Record<string, unknown> = {}) => ({
  currency: "USD", deductionAmount: 100, driverId: `driver-${id}`, driverName, grossEarnings: 2450, id, payPeriodCode: "PP-12A", payPeriodId: "pp-1",
  reimbursementAmount: 150, settlementNet: 2500, settlementNumber: `DS-${id}`, settlementType: "ORIGINAL", status: "CALCULATED", ...values,
});
const SETTLEMENTS = [
  settlement("s1", "Alex Driver"),
  settlement("s2", "Beth Runner", { currency: "EUR", settlementNet: 1150, settlementType: "ADJUSTMENT", status: "APPROVED" }),
  settlement("s3", "Charlie Brown", { payPeriodCode: "PP-11B", payPeriodId: "pp-0", settlementNet: 800, settlementType: "REVERSAL", status: "LOCKED" }),
];
const PERIODS = [
  { endDate: "2026-12-15", id: "pp-1", periodCode: "PP-12A", startDate: "2026-12-01", status: "OPEN" },
  { endDate: "2026-11-15", id: "pp-2", periodCode: "PP-11A", startDate: "2026-11-01", status: "CLOSED" },
];
const identity = { employeeId: "e1", id: "u1", roles: ["PAYROLL"], tenantKey: "tenant" };
const customs = { "/api/driver-settlements": SETTLEMENTS, "/api/pay-periods": PERIODS };
const open = (query = "", options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<SettlementList />, {
    at: { path: list, url: `${list}${query}` },
    customs,
    identity,
    lists: { drivers: [{ firstName: "Alex", id: "driver-s1", lastName: "Driver" }], settlements: SETTLEMENTS },
    others: <Route element={<p>Trang quyết toán</p>} path={show} />,
    ...options,
  });
const rowOf = async (name: string) => (await screen.findByRole("link", { name })).closest("tr")!;
const pick = async (label: string, option: string) => {
  const dialog = await screen.findByRole("dialog");
  fireEvent.mouseDown(within(dialog).getByLabelText(label));
  fireEvent.click(await screen.findByText(option, { selector: ".ant-select-item-option-content" }));
};
const calculate = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /Tính quyết toán/ }));
  await pick("Tài xế", "Alex Driver");
};

describe("SettlementList", () => {
  beforeEach(() => vi.mocked(driverAttendanceApi.getOverview).mockReset());

  it("mỗi dòng có tài xế, kỳ lương, loại, số tiền và trạng thái", async () => {
    await open();
    const first = await rowOf("Alex Driver");
    expect(await within(first).findByText("01/12/2026 đến 15/12/2026")).toBeInTheDocument();
    expect(within(first).getByText("Bản gốc")).toBeInTheDocument();
    expect(within(first).getByText("Đã tính")).toBeInTheDocument();
    expect(within(await rowOf("Beth Runner")).getByText("Điều chỉnh")).toBeInTheDocument();
    expect(within(await rowOf("Beth Runner")).getByText("Đã duyệt")).toBeInTheDocument();
    const last = await rowOf("Charlie Brown");
    expect(within(last).getByText("Bản đảo")).toBeInTheDocument();
    expect(within(last).getByText("Đã khóa")).toBeInTheDocument();
    // Kỳ không đọc được ngày thì ghi mã kỳ.
    expect(within(last).getByText("PP-11B")).toBeInTheDocument();
  });

  it("giữ loại tiền của từng dòng, không cộng các loại tiền với nhau và không có nút sửa", async () => {
    await open();
    expect(within(await rowOf("Alex Driver")).getByText("2.500,00 US$")).toBeInTheDocument();
    expect(within(await rowOf("Beth Runner")).getByText("1.150,00 €")).toBeInTheDocument();
    expect(screen.queryByText(/4\.450/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Sửa/ })).not.toBeInTheDocument();
  });

  it("chọn tab trạng thái hay tài xế thì máy chủ lọc, không lọc trên các dòng đang có", async () => {
    const { getList } = await open();
    await rowOf("Alex Driver");
    const lastFilters = () => getList.mock.calls.map(([params]) => params).filter(({ resource }) => resource === "settlements").at(-1)!.filters;
    fireEvent.click(screen.getByRole("tab", { name: /Chờ duyệt/ }));
    await waitFor(() => expect(lastFilters()).toContainEqual(expect.objectContaining({ field: "status", value: "IN_REVIEW" })));

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Tài xế" }));
    fireEvent.click(await screen.findByText("Alex Driver", { selector: ".ant-select-item-option-content" }));
    await waitFor(() => expect(lastFilters()).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "status", value: "IN_REVIEW" }),
      expect.objectContaining({ field: "driverId", value: "driver-s1" }),
    ])));
  });

  it("bấm vào dòng thì mở trang quyết toán", async () => {
    await open();
    fireEvent.click(within(await rowOf("Alex Driver")).getByText("Bản gốc"));
    expect(await screen.findByText("Trang quyết toán")).toBeInTheDocument();
  });

  it("tính quyết toán cho một tài xế trong kỳ đang mở rồi mở ngay quyết toán đó", async () => {
    const send = vi.fn<(options: CustomParams) => unknown>(() => SETTLEMENTS[0]);
    await open("", { customs: { ...customs, "/api/driver-settlements/calculate": send } });
    await calculate();
    fireEvent.mouseDown(within(screen.getByRole("dialog")).getByLabelText("Kỳ lương"));
    expect(await screen.findByText("01/12/2026 đến 15/12/2026", { selector: ".ant-select-item-option-content" })).toBeInTheDocument();
    // Kỳ đã đóng thì không tính được nữa.
    expect(screen.queryByText("01/11/2026 đến 15/11/2026", { selector: ".ant-select-item-option-content" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("01/12/2026 đến 15/12/2026", { selector: ".ant-select-item-option-content" }));
    fireEvent.click(screen.getByRole("button", { name: "Tính công" }));

    expect(await screen.findByText("Trang quyết toán")).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toMatchObject({ method: "post", payload: { driverId: "driver-s1", payPeriodId: "pp-1" } });
  });

  it("chưa chọn tài xế và kỳ thì chưa gửi", async () => {
    const send = vi.fn(() => SETTLEMENTS[0]);
    await open("", { customs: { ...customs, "/api/driver-settlements/calculate": send } });
    fireEvent.click(await screen.findByRole("button", { name: /Tính quyết toán/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Tính công" }));
    expect(await screen.findByText("Chọn tài xế.")).toBeInTheDocument();
    expect(screen.getByText("Chọn kỳ lương.")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("vai lương không đọc được danh sách tài xế thì lấy tên từ bảng chấm công", async () => {
    vi.mocked(driverAttendanceApi.getOverview).mockResolvedValue({ items: [{ driverId: "driver-s1", driverName: "Alex Driver" }] } as never);
    const { getList } = await open("", { denied: ["drivers:list"] });
    await calculate();
    expect(getList.mock.calls.some(([{ resource }]) => resource === "drivers")).toBe(false);
  });

  it("kế toán không có cả hai quyền thì chọn trong các tài xế đã có quyết toán và được báo trước", async () => {
    await open("", { denied: ["drivers:list", "drivers:ATTENDANCE_VIEW"] });
    await calculate();
    expect(screen.getByText("Vai của bạn chỉ thấy tài xế đã từng có quyết toán.")).toBeInTheDocument();
    expect(driverAttendanceApi.getOverview).not.toHaveBeenCalled();
  });

  it("không có quyền tính thì không có nút", async () => {
    await open("", { denied: ["settlements:SETTLEMENT_CALCULATE"] });
    await rowOf("Alex Driver");
    expect(screen.getByRole("link", { name: "Chính sách lương" })).toHaveAttribute("href", routes.resources.settlements.policies);
    expect(screen.queryByRole("button", { name: /Tính quyết toán/ })).not.toBeInTheDocument();
  });

  describe("mở kỳ lương (F-01)", () => {
    const openPeriodForm = async () => {
      const button = await screen.findByRole("button", { name: "Mở kỳ lương" });
      await waitFor(() => expect(button).not.toHaveClass("ant-btn-loading"));
      fireEvent.click(button);
      return screen.findByRole("dialog");
    };
    const send = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole("button", { name: "Mở kỳ lương" }));
    const periodsApi = (create: (options: CustomParams) => unknown) => ({
      ...customs, "/api/pay-periods": (options: CustomParams) => (options.method === "post" ? create(options) : PERIODS),
    });

    it("điền sẵn kỳ nối sau kỳ cuối rồi gửi đúng nội dung backend nhận", async () => {
      const create = vi.fn(({ payload }: CustomParams) => ({ id: "pp-new", status: "OPEN", ...(payload as object) }));
      await open("", { customs: periodsApi(create) });
      const dialog = await openPeriodForm();
      expect(within(dialog).getByLabelText("Ngày đầu kỳ")).toHaveValue("16/12/2026");
      expect(within(dialog).getByLabelText("Ngày cuối kỳ")).toHaveValue("31/12/2026");
      expect(within(dialog).getByLabelText("Mã kỳ")).toHaveValue("2026-12");
      send(dialog);
      await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
      expect(create.mock.calls[0][0].payload).toEqual({ endDate: "2026-12-31", paymentDate: null, periodCode: "2026-12", startDate: "2026-12-16" });
      expect(await screen.findByText("Đã mở kỳ lương 16/12/2026 đến 31/12/2026")).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });

    it("trùng ngày với kỳ đã có thì báo dưới ô ngày và chưa gửi", async () => {
      const create = vi.fn();
      await open("", { customs: periodsApi(create) });
      const dialog = await openPeriodForm();
      const start = within(dialog).getByLabelText("Ngày đầu kỳ");
      fireEvent.mouseDown(start);
      fireEvent.change(start, { target: { value: "10/12/2026" } });
      fireEvent.keyDown(start, { code: "Enter", key: "Enter" });
      send(dialog);
      expect(await within(dialog).findByText("Trùng ngày với kỳ 01/12/2026 đến 15/12/2026.")).toBeInTheDocument();
      expect(create).not.toHaveBeenCalled();
    });

    it("backend báo trùng mã thì lời báo nằm dưới ô mã, hộp vẫn mở", async () => {
      await open("", {
        customs: periodsApi(() => {
          throw new ApiHttpError({ code: "PAY_PERIOD_EXISTS", message: "Pay period code already exists", requestId: "period-1", statusCode: 400 });
        }),
      });
      const dialog = await openPeriodForm();
      send(dialog);
      await waitFor(() => expect(within(dialog).getByLabelText("Mã kỳ").closest(".ant-form-item")).toHaveClass("ant-form-item-has-error"));
      expect(within(dialog).queryByTestId("modal-error-alert")).not.toBeInTheDocument();
      expect(within(dialog).getByLabelText("Mã kỳ")).toHaveValue("2026-12");
    });

    it("chưa có kỳ nào đang mở thì mở được ngay trong hộp tính quyết toán", async () => {
      const periods: Record<string, unknown>[] = [PERIODS[1]];
      await open("", {
        customs: {
          ...customs,
          "/api/pay-periods": ({ method, payload }: CustomParams) => {
            if (method !== "post") return [...periods];
            const created = { id: "pp-new", status: "OPEN", ...(payload as object) };
            periods.push(created);
            return created;
          },
        },
      });
      fireEvent.click(await screen.findByRole("button", { name: /Tính quyết toán/ }));
      const dialog = await screen.findByRole("dialog");
      expect(await within(dialog).findByText("Chưa có kỳ lương nào đang mở")).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole("button", { name: "Mở kỳ lương" }));
      const period = (await screen.findByLabelText("Mã kỳ")).closest<HTMLElement>(".ant-modal")!;
      send(period);
      expect(await within(dialog).findByText("16/11/2026 đến 30/11/2026")).toBeInTheDocument();
      expect(within(dialog).queryByText("Chưa có kỳ lương nào đang mở")).not.toBeInTheDocument();
    });

    it("không có quyền tính quyết toán thì không thấy nút", async () => {
      await open("", { denied: ["settlements:SETTLEMENT_CALCULATE"] });
      await rowOf("Alex Driver");
      expect(screen.queryByRole("button", { name: "Mở kỳ lương" })).not.toBeInTheDocument();
    });
  });

  it("tài xế chưa có chính sách trả lương thì lời báo có nút sang màn chính sách", async () => {
    await open("", {
      customs: {
        ...customs,
        "/api/driver-settlements/calculate": () => {
          throw new ApiHttpError({ code: "DRIVER_PAY_POLICY_UNAVAILABLE", message: "No effective driver pay policy", requestId: "calc-1", statusCode: 409 });
        },
      },
    });
    await calculate();
    await pick("Kỳ lương", "01/12/2026 đến 15/12/2026");
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Tính công" }));
    const alert = await within(dialog).findByTestId("modal-error-alert");
    expect(alert).toHaveTextContent(/Tài xế chưa có chính sách trả lương/);
    expect(alert).toHaveTextContent(/calc-1/);
    expect(within(alert).getByRole("link", { name: "Mở Chính sách lương" })).toHaveAttribute("href", routes.resources.settlements.policies);
  });

  it("đọc danh sách lỗi thì báo lý do và cho thử lại", async () => {
    const { getList } = await open("", {
      failures: { "settlements:list": new ApiHttpError({ code: "SERVER_ERROR", message: "Máy chủ đang bận", requestId: null, statusCode: 500 }) },
    });
    const retry = await screen.findByRole("button", { name: /Thử lại/ });
    const before = getList.mock.calls.length;
    fireEvent.click(retry);
    await waitFor(() => expect(getList.mock.calls.length).toBeGreaterThan(before));
  });
});
