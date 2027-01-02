import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { DriverDirectoryPage } from "@/pages/drivers/DriverDirectoryPage";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const DRIVERS = [
  { id: "d1", email: "an@vi-du.vn", firstName: "Nguyễn Văn", lastName: "An", phoneNumber: "0903 118 402", status: "ACTIVE", joinedDate: "2023-03-02" },
  { id: "d2", email: "dung@vi-du.vn", firstName: "Phạm Văn", lastName: "Dũng", phoneNumber: null, status: "ACTIVE", joinedDate: "2022-05-10" },
];
const TRUCKS = [{ id: "t1", number: "51C-482.16", licensePlate: "51C-482.16", status: "AVAILABLE", type: "BOX_TRUCK", mainDriverId: "d1" }];

const api = vi.hoisted(() => ({
  getOperationalStatus: vi.fn(),
  getOverview: vi.fn(),
  listDrivers: vi.fn(),
  listExpiring: vi.fn(),
  listRecords: vi.fn(),
}));
vi.mock("@/api/drivers/driver-profile.api", () => ({ driverProfileApi: api }));
vi.mock("@/api/drivers/driver-attendance.api", () => ({ driverAttendanceApi: api }));
vi.mock("@/hooks/tms-flow/useTmsQueries", () => ({ useTmsTrucks: () => ({ data: { items: TRUCKS } }) }));
vi.mock("@/hooks/tms-flow/useMapTerminals", () => ({ useMapTerminals: () => [] }));
vi.mock("@/components/map/TruckMap", () => ({ TruckMap: () => <div data-testid="truck-map" /> }));

const page = (items: unknown[]) => ({ items, totalItems: items.length });
const paper = (values: object) => ({ active: true, expiryDate: "2029-08-14", expiryStatus: "VALID", id: "p", ...values });

beforeEach(() => {
  api.listDrivers.mockImplementation(async ({ availability }: { availability?: string }) => {
    if (availability === "AVAILABLE") return page([DRIVERS[0]]);
    return page(availability ? [] : DRIVERS);
  });
  api.listExpiring.mockResolvedValue(page([
    { daysUntilExpiry: 19, driverId: "d1", expiryDate: "2027-01-12", expiryStatus: "EXPIRING_SOON", itemId: "x", type: "HEALTH_CHECK" },
  ]));
  api.getOverview.mockResolvedValue(page([
    { activeShiftCheckInAt: "2026-12-24T00:30:00Z", activeShiftStatus: "OPEN", completedShifts: 0, driverId: "d1", totalNetWorkMinutes: 92, totalShifts: 1 },
  ]));
  api.getOperationalStatus.mockResolvedValue({ availability: "AVAILABLE", driverId: "d1", leaveBalanceDays: 9 });
  api.listRecords.mockImplementation(async (_id: string, kind: string) =>
    page([kind === "licenses" ? paper({ licenseClass: "C" }) : paper({})]));
});

const open = (options: RenderWithRefineOptions = {}, url = "/drivers") =>
  renderWithRefine(<DriverDirectoryPage />, { at: { path: "/drivers", url }, lists: { drivers: DRIVERS }, ...options });

describe("Danh sách tài xế", () => {
  it("mỗi tài xế một dòng: tình trạng, xe, ca làm và giấy sắp hết hạn", async () => {
    await open();

    const row = (await screen.findByText("Nguyễn Văn An")).closest("tr") as HTMLElement;
    expect(await within(row).findByText("Sẵn sàng")).toBeInTheDocument();
    expect(within(row).getByText("51C-482.16")).toBeInTheDocument();
    expect(await within(row).findByText("Đã làm 1 giờ 32")).toBeInTheDocument();
    expect(await within(row).findByText("12/01/2027")).toBeInTheDocument();
    expect(within(row).getByText("Khám sức khỏe")).toBeInTheDocument();

    const other = screen.getByText("Phạm Văn Dũng").closest("tr") as HTMLElement;
    expect(within(other).getByText("Chưa ghi")).toBeInTheDocument();
    expect(within(other).getByText("Chưa gán xe")).toBeInTheDocument();
    expect(within(other).getByText("Không có trong 90 ngày tới")).toBeInTheDocument();
  });

  it("tab ghi số người và lọc theo tình trạng ở backend", async () => {
    const { getList } = await open();

    const tab = await screen.findByRole("tab", { name: /Sẵn sàng/ });
    await waitFor(() => expect(tab).toHaveTextContent(/Sẵn sàng\s*1/));
    fireEvent.click(tab);

    await waitFor(() => expect(getList).toHaveBeenLastCalledWith(expect.objectContaining({
      filters: expect.arrayContaining([expect.objectContaining({ field: "availability", value: "AVAILABLE" })]),
      resource: "drivers",
    })));
  });

  it("không tải được giấy tờ thì không nói là không có giấy nào sắp hết hạn", async () => {
    api.listExpiring.mockRejectedValue(new Error("down"));
    await open();
    await screen.findByText("Nguyễn Văn An");
    await waitFor(() => expect(api.listExpiring).toHaveBeenCalled());
    expect(screen.queryByText("Không có trong 90 ngày tới")).toBeNull();
  });

  it("nút Thêm tài xế mở trang nhập hồ sơ, không có quyền thì không hiện", async () => {
    const { unmount } = await open();
    expect(await screen.findByRole("link", { name: /Thêm tài xế/ })).toHaveAttribute("href", "/drivers/create");
    unmount();
    await open({ canCreate: false });
    await screen.findByText("Nguyễn Văn An");
    expect(screen.queryByRole("link", { name: /Thêm tài xế/ })).toBeNull();
  });
});

describe("Ngăn xem nhanh tài xế", () => {
  it("đủ điều kiện thì có lối sang điều phối", async () => {
    await open({}, "/drivers?view=d1");
    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText("Bằng lái hạng C")).toBeInTheDocument();
    expect(within(drawer).getByText("Còn 9 ngày")).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "0903 118 402" })).toHaveAttribute("href", "tel:0903118402");
    expect(within(drawer).getByRole("link", { name: "Xếp chuyến" })).toHaveAttribute("href", "/tms/dispatch");
    expect(within(drawer).getByRole("link", { name: "Mở hồ sơ" })).toHaveAttribute("href", "/drivers/show/d1");
  });

  it("bằng lái quá hạn thì báo đỏ, khóa nút xếp chuyến và nói lý do", async () => {
    api.listRecords.mockResolvedValue(page([paper({ expiryDate: "2020-01-01", expiryStatus: "EXPIRED", licenseClass: "C" })]));
    await open({}, "/drivers?view=d1");
    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText(/^Bằng lái đã quá hạn/)).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: /^Xếp chuyến\. Bằng lái đã quá hạn/ })).toBeDisabled();
  });

  it("tài xế chưa ai ghi tình trạng (404) vẫn xem được giấy tờ", async () => {
    api.getOperationalStatus.mockRejectedValue(new ApiHttpError({ code: "NOT_FOUND", message: "", requestId: "r", statusCode: 404 }));
    await open({}, "/drivers?view=d1");
    expect(await screen.findByText("Bằng lái hạng C")).toBeInTheDocument();
    expect(screen.queryByText("Phép năm")).toBeNull();
  });
});
