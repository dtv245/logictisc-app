/** Trang một quyết toán: số của backend, từng bước duyệt, xử lý lệch km, bản điều chỉnh và bảng in. */
import type { CustomParams } from "@refinedev/core";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { routes } from "@/constants/routes";
import { ApiHttpError } from "@/lib/httpError";
import { SettlementPrint } from "@/pages/settlements/SettlementPrint";
import { SettlementShow } from "@/pages/settlements/SettlementShow";
import { renderFinance } from "@/tests/fixtures/FinanceTestHarness";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";
import { settlement, settlementId } from "@/tests/fixtures/settlement";
import type { DriverSettlementView, SettlementLineView } from "@/types/settlements/settlement.dto";
import { KM_PER_MILE } from "@/utils/loads/loadUnits";

vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-finance", tenantName: "Vận tải Kiểm Thử" } }) }));

const page = <Routes><Route element={<SettlementShow />} path="/settlements/:id" /></Routes>;
const options = { initialEntries: [`/settlements/${settlementId}`] };
const title = "Settlement for Driver Contract";
const detailUrl = `/api/driver-settlements/${settlementId}`;
const isDetail = ({ method, url }: CustomParams) => method === "get" && url === detailUrl;
const posts = (request: { mock: { calls: [CustomParams][] } }) => request.mock.calls.filter(([{ method }]) => method === "post");
const more = async (item: string) => {
  fireEvent.click(await screen.findByRole("button", { name: /More actions/ }));
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
  return screen.findByRole("dialog");
};

describe("SettlementShow", () => {
  it("hiện đúng tổng của backend dù không khớp tổng các dòng, kèm bước đang làm và bản chính sách đã dùng", async () => {
    const request = vi.fn(async (params: CustomParams) => (isDetail(params) ? settlement : []));
    await renderFinance(page, request, options);
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.getByText("€811.01")).toBeInTheDocument();
    expect(screen.getByText("€777.12")).toBeInTheDocument();
    expect(screen.getByText("-€17.00")).toBeInTheDocument();
    expect(screen.getByText("€40.00")).toBeInTheDocument();
    expect(screen.getByText("Pay policy, version 3")).toBeInTheDocument();
    expect(screen.getByText("Check mileage gaps").closest(".ant-steps-item")).toHaveClass("ant-steps-item-process");
    // Công việc nguồn của khoản tiền: 100 dặm là 160,9 km.
    const line = screen.getByText("Mileage pay").closest("tr")!;
    expect(within(line).getByText(/160\.9/)).toBeInTheDocument();
    expect(within(line).getByText("€25.00")).toBeInTheDocument();
    // Quyết toán chưa khóa thì chưa thể có bản điều chỉnh, không hỏi máy chủ.
    expect(request.mock.calls.some(([{ url }]) => url === "/api/driver-settlements")).toBe(false);
  });

  it("quyết toán đã khóa liệt kê đúng các bản điều chỉnh lập từ nó", async () => {
    const child = { ...settlement, id: "child-id", parentSettlementId: settlementId, settlementType: "ADJUSTMENT" };
    const request = vi.fn(async (params: CustomParams) => {
      if (isDetail(params)) return { ...settlement, status: "LOCKED" };
      return params.url === "/api/driver-settlements" ? [child, { ...settlement, id: "unrelated", settlementType: "REVERSAL" }] : [];
    });
    await renderFinance(page, request, options);
    const card = (await screen.findByText("Adjustments and reversals")).closest<HTMLElement>(".ant-card")!;
    expect(within(card).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["/settlements/child-id"]);
    expect(request.mock.calls.find(([{ url }]) => url === "/api/driver-settlements")?.[0].query)
      .toMatchObject({ driverId: settlement.driverId, payPeriodId: settlement.payPeriodId });
  });

  it("phải xác nhận mới gửi, đang gửi thì khóa nút và gửi xong đọc lại quyết toán này", async () => {
    let finish: (value: unknown) => void = () => undefined;
    const request = vi.fn(async (params: CustomParams) => {
      if (params.method === "post") return new Promise((resolve) => { finish = resolve; });
      return isDetail(params) ? settlement : [];
    });
    await renderFinance(page, request, options);
    const trigger = await screen.findByRole("button", { name: "Send for approval" });
    fireEvent.click(trigger);
    expect(posts(request)).toHaveLength(0);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Send this settlement of €811.01 for approval?")).toBeInTheDocument();
    const confirm = within(dialog).getByRole("button", { name: "Send for approval" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(posts(request)).toHaveLength(1));
    expect(trigger).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish({ ...settlement, status: "IN_REVIEW" });
    await waitFor(() => expect(request.mock.calls.filter(([params]) => isDetail(params))).toHaveLength(2));
  });

  it.each(["LOCKED", "PAID"] as const)("quyết toán %s không sửa được, chỉ còn bản điều chỉnh và bản đảo", async (status) => {
    await renderFinance(page, async (params) => (isDetail(params) ? { ...settlement, status } : []), options);
    fireEvent.click(await screen.findByRole("button", { name: /More actions/ }));
    expect((await screen.findAllByRole("menuitem")).map(({ textContent }) => textContent)).toEqual(["Create an adjustment", "Reverse the settlement"]);
    for (const name of ["Approve", "Lock, send to payroll", "Send for approval", "Edit"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
  });

  it("đang chờ kiểm tra thì hiện lý do, chưa gửi duyệt được cho tới khi báo đã kiểm tra xong", async () => {
    const request = vi.fn(async (params: CustomParams) =>
      isDetail(params) ? { ...settlement, status: "VALIDATION_REQUIRED", validationReason: "Missing policy" } : []);
    await renderFinance(page, request, options);
    expect(await screen.findByText("Missing policy")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Send for approval" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Lock, send to payroll" })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: "Check done" }));
    await waitFor(() => expect(posts(request).map(([{ url }]) => url)).toEqual([`${detailUrl}/resolve-validation`]));
  });

  it("đảo quyết toán phải có lý do và gửi đúng lệnh", async () => {
    const childId = "55555555-5555-4555-8555-555555555555";
    const request = vi.fn(async (params: CustomParams) => {
      if (params.method === "post") return { ...settlement, id: childId, parentSettlementId: settlementId, settlementType: "REVERSAL" };
      return isDetail(params) ? { ...settlement, status: "LOCKED" } : [];
    });
    await renderFinance(page, request, options);
    const dialog = await more("Reverse the settlement");
    fireEvent.click(within(dialog).getByRole("button", { name: "Create the reversal" }));
    expect(await within(dialog).findByText("Enter a reason.")).toBeInTheDocument();
    expect(posts(request)).toHaveLength(0);
    fireEvent.change(within(dialog).getByLabelText("Reason for the reversal"), { target: { value: " Correct historical pay " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create the reversal" }));
    await waitFor(() => expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: "post", payload: { reason: "Correct historical pay" }, url: `${detailUrl}/reversal`,
    })));
  });

  it("backend từ chối thì hiện lý do kèm mã yêu cầu và giữ chữ đã nhập", async () => {
    const refused = new ApiHttpError({ code: "INVALID_SETTLEMENT_TRANSITION", message: "Refresh settlement", requestId: "request-7", statusCode: 409 });
    const request = vi.fn(async (params: CustomParams) => {
      if (params.method === "post") throw refused;
      return isDetail(params) ? settlement : [];
    });
    await renderFinance(page, request, options);
    const dialog = await more("Send back for a check");
    fireEvent.change(within(dialog).getByLabelText("What needs checking"), { target: { value: "Trip 301" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send back for a check" }));
    expect(await within(dialog).findByText(/request-7/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText("What needs checking")).toHaveValue("Trip 301");
  });

  it("không có quyền hoặc địa chỉ sai thì không gọi máy chủ", async () => {
    const request = vi.fn(async () => settlement);
    const first = await renderFinance(page, request, { ...options, role: "DISPATCHER" });
    expect(await screen.findByText("Access denied")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
    first.unmount();
    await renderFinance(page, request, { initialEntries: ["/settlements/malformed"] });
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(request.mock.calls.some(([params]: unknown[]) => (params as CustomParams).url.includes("malformed"))).toBe(false);
  });

  it("phân biệt đang tải, không có dữ liệu và lỗi có nút thử lại", async () => {
    const loading = await renderFinance(page, () => new Promise(() => undefined), options);
    expect(document.querySelector(".ant-skeleton")).not.toBeNull();
    loading.unmount();

    const empty = await renderFinance(page, async (params) => (isDetail(params) ? null : []), options);
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
    empty.unmount();

    let reads = 0;
    await renderFinance(page, async (params) => {
      if (!isDetail(params)) return [];
      reads += 1;
      if (reads === 1) throw new ApiHttpError({ code: "SERVER_ERROR", message: "Unavailable detail", requestId: null, statusCode: 500 });
      return settlement;
    }, options);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
  });
});

/** Hai chuyến trả 2.800 ₫ mỗi km; chuyến 301 chạy nhiều hơn kế hoạch 39 km. */
const miles = (km: number) => km / KM_PER_MILE;
const mileage = (tripId: string, km: number): SettlementLineView => ({
  amount: km * 2800, currency: "VND", description: `Trip ${tripId}`, id: `line-${tripId}`, lineClass: "EARNING", lineType: "MILEAGE",
  quantity: miles(km), rate: 2800 * KM_PER_MILE, sourceId: `assignment-${tripId}`, tripId, unit: "MILE",
});
const RUN: DriverSettlementView = {
  ...settlement, currency: "VND", deductionAmount: 1_000_000, driverId: "driver-an", driverName: "Nguyễn Văn An", grossEarnings: 2_248_400,
  lines: [
    mileage("trip-291", 382),
    mileage("trip-301", 421),
    { amount: 1_000_000, currency: "VND", description: "Tạm ứng ngày 05/12", id: "advance", lineClass: "DEDUCTION", lineType: "ADVANCE", quantity: 1, rate: 1_000_000, sourceId: "e1", unit: "ITEM" },
  ],
  reimbursementAmount: 0, settlementNet: 1_248_400,
};
const assignment = (tripId: string, plannedKm: number, actualKm: number | null) =>
  [{ actualMiles: actualKm === null ? null : miles(actualKm), driverId: "driver-an", id: `assignment-${tripId}`, plannedMiles: miles(plannedKm) }];
const RUN_CUSTOMS = {
  [detailUrl]: RUN,
  "/api/driver-settlements": [],
  "/api/pay-periods": [{ endDate: "2026-12-15", id: settlement.payPeriodId, periodCode: "PP-12A", startDate: "2026-12-01", status: "OPEN" }],
  "/api/trips/trip-291/drivers": assignment("trip-291", 382, 382),
  "/api/trips/trip-301/drivers": assignment("trip-301", 382, 421),
};
const LISTS = {
  trips: [
    { completedAt: "2026-12-03T08:00:00Z", id: "trip-291", name: "Dĩ An đi Cần Thơ", number: 291 },
    { completedAt: "2026-12-11T08:00:00Z", id: "trip-301", name: "Dĩ An đi Cần Thơ", number: 301 },
  ],
};
const { print, show } = routes.resources.settlements;
const openRun = (values: RenderWithRefineOptions = {}, isPrint = false) =>
  renderWithRefine(isPrint ? <SettlementPrint /> : <SettlementShow />, {
    at: { path: isPrint ? print : show, url: (isPrint ? print : show).replace(":id", settlementId) },
    customs: RUN_CUSTOMS,
    identity: { id: "u1", roles: ["ADMIN"], tenantKey: "tenant-finance" },
    lists: LISTS,
    ...values,
  });
const gapText = "Chuyến 301 chạy nhiều hơn kế hoạch 39 km (10%)";

describe("quyết toán tính theo chuyến", () => {
  it("mỗi chuyến có km kế hoạch, km thực tế và tiền công; cuối bảng có dòng cộng", async () => {
    await openRun();
    const table = (await screen.findByText("Các chuyến trong kỳ")).closest<HTMLElement>(".ant-card")!;
    const link = await within(table).findByRole("link", { name: "Chuyến 301" });
    expect(link).toHaveAttribute("href", "/trips/show/trip-301");
    const row = link.closest("tr")!;
    expect(within(row).getByText("382")).toBeInTheDocument();
    expect(within(row).getByText("421").closest(".ant-typography")).toHaveClass("ant-typography-danger");
    expect(within(row).getAllByText("1.178.800 ₫")).toHaveLength(2);
    expect(within(table).getByText("2.800 ₫ mỗi km")).toBeInTheDocument();
    const total = within(table).getByText("2 chuyến").closest("tr")!;
    expect(within(total).getByText("764")).toBeInTheDocument();
    expect(within(total).getByText("803")).toBeInTheDocument();
    expect(screen.getByText("Kỳ 01/12/2026 đến 15/12/2026")).toBeInTheDocument();
    // Khoản trừ nằm ở bảng riêng, có dấu trừ.
    const advance = screen.getByText("Tạm ứng").closest("tr")!;
    expect(within(advance).getByText("-1.000.000 ₫")).toBeInTheDocument();
  });

  it("chuyến lệch từ 10% được nêu rõ và trả về kiểm tra với lý do điền sẵn", async () => {
    const send = vi.fn<(params: CustomParams) => unknown>(() => ({ ...RUN, status: "VALIDATION_REQUIRED" }));
    await openRun({ customs: { ...RUN_CUSTOMS, [`${detailUrl}/require-validation`]: send } });
    expect(await screen.findByText(gapText)).toBeInTheDocument();
    expect(screen.getByText("Tiền công đang tính theo 421 km. Hỏi tài xế lý do trước khi duyệt.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ghi cần kiểm tra" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Cần kiểm tra điều gì")).toHaveValue("Chuyến 301 chạy 421 km, kế hoạch 382 km.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Trả về bước kiểm tra" }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(send.mock.calls[0][0].payload).toEqual({ reason: "Chuyến 301 chạy 421 km, kế hoạch 382 km." });
  });

  it("vẫn gửi duyệt được khi còn chuyến lệch, nhưng hộp xác nhận nhắc lại", async () => {
    await openRun();
    await screen.findByText(gapText);
    fireEvent.click(screen.getByRole("button", { name: "Gửi duyệt" }));
    expect(await within(await screen.findByRole("dialog")).findByText("Còn 1 chuyến lệch km từ 10% trở lên.")).toBeInTheDocument();
  });

  it("chưa có số km thực tế thì ghi gạch ngang, không kết luận là lệch", async () => {
    await openRun({ customs: { ...RUN_CUSTOMS, "/api/trips/trip-301/drivers": assignment("trip-301", 382, null) } });
    const row = (await screen.findByRole("link", { name: "Chuyến 301" })).closest("tr")!;
    expect(within(row).getByText("—")).toBeInTheDocument();
    // Số km tính tiền hiện thành cột riêng vì không trùng số km thực tế.
    expect(within(row).getByText("421")).toBeInTheDocument();
    expect(screen.queryByText(/chạy nhiều hơn kế hoạch/)).not.toBeInTheDocument();
  });

  it("vai không xem được chuyến thì vẫn thấy km tính tiền và được nói rõ lý do", async () => {
    await openRun({ denied: ["trips:show", "loads:show"] });
    expect(await screen.findByText(/Vai của bạn không xem được chuyến xe/)).toBeInTheDocument();
    const row = screen.getByText("Chuyến thứ 2").closest("tr")!;
    expect(within(row).getByText("421")).toBeInTheDocument();
    expect(screen.queryByText("Km kế hoạch")).not.toBeInTheDocument();
  });

  it("đọc chuyến lỗi thì số tiền vẫn hiện và có nút thử lại", async () => {
    await openRun({ failures: { "trips:show": new ApiHttpError({ code: "SERVER_ERROR", message: "Lỗi", requestId: null, statusCode: 500 }) } });
    const alert = (await screen.findByText("Chưa đọc được số km của vài chuyến.")).closest<HTMLElement>(".ant-alert")!;
    expect(within(alert).getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
    expect(screen.getAllByText("1.178.800 ₫").length).toBeGreaterThan(0);
  });

  it("bảng in có đủ chuyến, khoản trừ, số tiền, chỗ ghi ý kiến và ba chữ ký", async () => {
    const printSheet = vi.spyOn(window, "print").mockImplementation(() => undefined);
    await openRun({}, true);
    const button = await screen.findByRole("button", { name: "In hoặc lưu PDF" });
    await waitFor(() => expect(button).toBeEnabled());
    const sheet = screen.getByTestId("settlement-sheet");
    for (const text of ["BẢNG CÔNG TÀI XẾ", "Vận tải Kiểm Thử", "Nguyễn Văn An", "Chuyến 301", "Tạm ứng", "1.248.400 ₫", "Ý kiến của tài xế", "Người lập", "Người duyệt"]) {
      expect(within(sheet).getAllByText(text).length).toBeGreaterThan(0);
    }
    expect(within(sheet).getAllByText("Ký, ghi rõ họ tên")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Về quyết toán" })).toHaveAttribute("href", `/settlements/${settlementId}`);
    fireEvent.click(button);
    expect(printSheet).toHaveBeenCalledTimes(1);
  });
});
