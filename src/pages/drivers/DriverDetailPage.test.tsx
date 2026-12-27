import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { DriverDetailPage } from "@/pages/drivers/DriverDetailPage";
import { DriverPayrollProfilePage } from "@/pages/drivers/DriverProfilePage";
import { timelineFixture, tripFixture } from "@/tests/fixtures/driverRecords";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const AN = {
  id: "d1", email: "an@vi-du.vn", firstName: "Nguyễn Văn", joinedDate: "2023-03-02", lastName: "An", phoneNumber: "0903 118 402",
  salaryAmount: 4506.16, salaryCurrency: "VND", salaryType: "PER_MILE", status: "ACTIVE",
};
const TRUCKS = [{ id: "t1", number: "51C-482.16", licensePlate: "51C-482.16", mainDriverId: "d1", status: "AVAILABLE", type: "BOX_TRUCK" }];

const api = vi.hoisted(() => ({ getDriverTimeline: vi.fn(), getOperationalStatus: vi.fn(), getProfile: vi.fn(), listRecords: vi.fn() }));
vi.mock("@/api/drivers/driver-profile.api", () => ({ driverProfileApi: api }));
vi.mock("@/api/drivers/driver-attendance.api", () => ({ driverAttendanceApi: api }));
vi.mock("@/hooks/tms-flow/useTmsQueries", () => ({ useTmsTrucks: () => ({ data: { items: TRUCKS }, refetch: vi.fn() }) }));
vi.mock("@/hooks/tms-flow/useMapTerminals", () => ({ useMapTerminals: () => [] }));
vi.mock("@/components/map/TruckMap", () => ({ TruckMap: () => <div data-testid="truck-map" /> }));
vi.mock("@/hooks/settlements/settlement.query", () => ({
  usePayPeriods: () => ({ payPeriods: [] }),
  useSettlements: () => ({ settlements: [{ driverId: "d1", driverName: "Nguyễn Văn An", id: "s1", status: "LOCKED" }] }),
}));
vi.mock("@/hooks/settlements/driverPayPolicy.query", () => ({ useDriverPayPolicies: () => ({ policies: [] }) }));

const page = (items: unknown[]) => ({ items, totalItems: items.length });
const paper = (values: object) => ({ active: true, expiryDate: "2029-08-14", expiryStatus: "VALID", id: "p", ...values });
const httpError = (statusCode: number) => new ApiHttpError({ code: `HTTP_${statusCode}`, message: "", requestId: null, statusCode });

beforeEach(() => {
  vi.clearAllMocks();
  api.getDriverTimeline.mockResolvedValue(timelineFixture([]));
  api.getOperationalStatus.mockResolvedValue({ availability: "AVAILABLE", driverId: "d1", leaveBalanceDays: 9 });
  api.getProfile.mockRejectedValue(httpError(404));
  api.listRecords.mockImplementation(async (_id: string, kind: string) =>
    page(kind === "licenses" ? [paper({ licenseClass: "C", licenseNumber: "****4821" })] : kind === "health-checks" ? [paper({})] : []));
});

const open = (url = "/drivers/d1", options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<DriverDetailPage />, {
    at: { path: "/drivers/:id", url },
    lists: { drivers: [AN], trips: [tripFixture({ dispatchedAt: new Date().toISOString(), truckId: "t1" })] },
    ...options,
  });

describe("Hồ sơ tài xế", () => {
  it("ghi tên, tình trạng, xe, bằng lái và điều kiện nhận chuyến, không lộ mã thô", async () => {
    await open();

    expect(await screen.findByRole("heading", { level: 2, name: "Nguyễn Văn An" })).toBeInTheDocument();
    expect(await screen.findAllByText("Sẵn sàng")).not.toHaveLength(0);
    expect(screen.getByRole("link", { name: "51C-482.16" })).toHaveAttribute("href", "/trucks/show/t1");
    expect(await screen.findByText("Đủ điều kiện nhận chuyến")).toBeInTheDocument();
    expect(await screen.findByText("Bằng lái hạng C")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /0903 118 402/ })).toHaveAttribute("href", "tel:0903118402");
    expect(document.body.textContent).not.toMatch(/PER_MILE|AVAILABLE|undefined/);
  });

  it.each([["trips", "Chuyến"], ["attendance", "Chấm công"], ["papers", "Giấy tờ"]])("mở thẳng ?tab=%s", async (tab, label) => {
    await open(`/drivers/d1?tab=${tab}`);
    expect(await screen.findByRole("tab", { name: label })).toHaveAttribute("aria-selected", "true");
  });

  it("đổi tab thì địa chỉ trang đổi theo", async () => {
    await open();
    fireEvent.click(await screen.findByRole("tab", { name: "Giấy tờ" }));
    expect(await screen.findByText("•••• 4821", { selector: "td" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Giấy tờ" })).toHaveAttribute("aria-selected", "true");
  });

  it("giấy hết hạn thì báo đỏ và khóa nút xếp chuyến", async () => {
    const past = new Date(Date.now() - 4 * 86_400_000).toISOString().slice(0, 10);
    api.listRecords.mockImplementation(async (_id: string, kind: string) =>
      page(kind === "licenses" ? [paper({ expiryDate: past, expiryStatus: "EXPIRED", licenseClass: "C" })] : kind === "health-checks" ? [paper({})] : []));
    await open("/drivers/d1", { lists: { drivers: [AN] } });

    expect(await screen.findByText(/Bằng lái đã quá hạn/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Xếp chuyến\. .*Bằng lái/i })).toBeDisabled();
  });

  it("thiếu quyền thì ẩn tab Lương, tab Chấm công và nút sửa", async () => {
    await open("/drivers/d1", { denied: ["drivers:DRIVER_PAYROLL_PROFILE_VIEW", "drivers:ATTENDANCE_VIEW", "drivers:edit"] });

    const tabs = within(await screen.findByRole("tablist"));
    expect(tabs.queryByRole("tab", { name: "Lương" })).not.toBeInTheDocument();
    expect(tabs.queryByRole("tab", { name: "Chấm công" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sửa hồ sơ" })).not.toBeInTheDocument();
    expect(api.getDriverTimeline).not.toHaveBeenCalled();
  });

  it.each([[403, "Không có quyền truy cập"], [404, "Không tìm thấy trang"]])("lỗi %i thì nói đúng lý do", async (status, text) => {
    await open("/drivers/d1", { failures: { "drivers:show": httpError(status) } });
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("tải lỗi thì thử lại được", async () => {
    const failures: Record<string, Error> = { "drivers:show": httpError(500) };
    await open("/drivers/d1", { failures });
    const retry = await screen.findByRole("button", { name: /Thử lại/ });
    delete failures["drivers:show"];
    fireEvent.click(retry);
    expect(await screen.findByRole("heading", { level: 2, name: "Nguyễn Văn An" })).toBeInTheDocument();
  });
});

describe("Hồ sơ nhân sự mở từ bảng lương", () => {
  const openHr = (denied: string[]) =>
    renderWithRefine(<DriverPayrollProfilePage />, {
      at: { path: "/driver-profiles/:driverId", url: "/driver-profiles/d1" },
      denied,
      others: <Route element={<p>Hồ sơ đầy đủ</p>} path="/drivers/show/:id" />,
    });

  it("người làm lương thấy hợp đồng, bảo hiểm và tài khoản, không gọi bằng lái hay sức khỏe", async () => {
    await openHr(["drivers:show"]);

    expect(await screen.findByTestId("driver-hr-page")).toBeInTheDocument();
    expect(screen.getByText("Tài khoản nhận lương")).toBeInTheDocument();
    await waitFor(() => expect(api.listRecords.mock.calls.map(([, kind]) => kind)).toEqual(expect.arrayContaining(["contracts", "insurances"])));
    expect(api.listRecords.mock.calls.some(([, kind]) => kind === "licenses" || kind === "health-checks")).toBe(false);
  });

  it("người xem được hồ sơ đầy đủ thì chuyển thẳng tới đó", async () => {
    await openHr([]);
    expect(await screen.findByText("Hồ sơ đầy đủ")).toBeInTheDocument();
  });

  it("không có quyền thì báo không có quyền", async () => {
    await openHr(["drivers:show", "drivers:DRIVER_PAYROLL_PROFILE_VIEW"]);
    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
  });
});
