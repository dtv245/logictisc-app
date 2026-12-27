/** Bảng công cả đội: kỳ đang xem, ca thiếu giờ ra, quyền và lỗi tải. */
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { ApiHttpError } from "@/lib/httpError";
import { DriverAttendancePage } from "@/pages/drivers/DriverAttendancePage";
import { shiftFixture, timelineFixture } from "@/tests/fixtures/driverRecords";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";

vi.mock("@/api/drivers/driver-attendance.api", () => ({
  driverAttendanceApi: { getDriverTimeline: vi.fn(), getOverview: vi.fn() },
}));

const row: DriverAttendanceOverviewRowView = {
  activeShiftCheckInAt: null, activeShifts: 0, activeShiftStatus: null, completedShifts: 1, driverId: "driver-1", driverName: "Nguyễn Văn An",
  totalBreakMinutes: 30, totalGrossMinutes: 600, totalNetWorkMinutes: 570, totalOvertimeMinutes: 90, totalRegularMinutes: 480, totalShifts: 1,
};
const openShift = shiftFixture({ checkOutAt: null, id: "shift-2", status: "OPEN", truckId: "truck-1", workDate: "2026-12-17", checkInAt: "2026-12-17T00:05:00Z" });
const paged = (items: DriverAttendanceOverviewRowView[]) => ({
  currentPage: 1, hasNext: false, items, pageSize: 20, totalItems: items.length, totalPages: 1,
});
const serverError = () => new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 });

const show = (query = "?date=2026-12-14", options: Parameters<typeof renderWithRefine>[1] = {}) =>
  renderWithRefine(<DriverAttendancePage />, {
    at: { path: driverProfileRoutes.attendance, url: `${driverProfileRoutes.attendance}${query}` },
    ...options,
  });

describe("DriverAttendancePage", () => {
  beforeEach(() => {
    vi.mocked(driverAttendanceApi.getOverview).mockReset().mockImplementation(async ({ status }) =>
      paged(status === "ON_BREAK" ? [] : [status ? { ...row, activeShiftCheckInAt: openShift.checkInAt, activeShiftStatus: "OPEN" } : row]));
    vi.mocked(driverAttendanceApi.getDriverTimeline).mockReset().mockResolvedValue({
      ...timelineFixture([shiftFixture({ netWorkMinutes: 570 }), openShift]), activeShift: openShift,
    });
  });

  it("theo tuần: mỗi ngày một cột, có giờ làm, ca thiếu giờ ra và tổng tuần", async () => {
    await show();

    expect(await screen.findByRole("button", { name: "9 giờ 30" })).toBeInTheDocument();
    expect(screen.getByText("14/12 đến 20/12/2026")).toBeInTheDocument();
    for (const day of ["T2 14", "T4 16", "CN 20"]) expect(screen.getByRole("columnheader", { name: day })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thiếu giờ ra" })).toBeInTheDocument();
    expect(screen.getByText("Làm thêm 1 giờ 30")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Nguyễn Văn An" })).toHaveAttribute("href", "/drivers/show/driver-1?tab=attendance");
  });

  it("theo tháng: chỉ gọi số tổng, không gọi ca của từng tài xế trong tháng", async () => {
    await show("?unit=month&date=2026-12-14");

    expect(await screen.findByText("Tháng 12 năm 2026")).toBeInTheDocument();
    expect(await screen.findByRole("columnheader", { name: "Ca chưa có giờ ra" })).toBeInTheDocument();
    expect(driverAttendanceApi.getOverview).toHaveBeenCalledWith(
      expect.objectContaining({ from: "2026-12-01", page: 1, timezone: "Asia/Ho_Chi_Minh", to: "2026-12-31" }), expect.anything());
    expect(driverAttendanceApi.getDriverTimeline).not.toHaveBeenCalledWith("driver-1", expect.objectContaining({ from: "2026-12-01" }), expect.anything());
  });

  it("ca quên chấm giờ ra: gợi ý giờ kết thúc chuyến cuối và mở form điền sẵn", async () => {
    await show(undefined, { lists: { trips: [{ completedAt: "2026-12-17T09:40:00Z", id: "t1", number: 306, status: "COMPLETED", truckId: "truck-1" }] } });

    fireEvent.click(await screen.findByRole("button", { name: "Ghi giờ ra 16:40" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("Ca đang mở được hủy rồi ghi lại với giờ ra mới");
    expect(screen.getByLabelText(/Lý do/)).toHaveValue("Quên chấm giờ ra, lấy theo giờ kết thúc chuyến 306");
    expect(screen.getByLabelText("Giờ ra ca")).toHaveValue("17/12/2026 16:40");
  });

  it("nhân viên lương chỉ xem: không có nút ghi ca, tên mở phần lương", async () => {
    await show(undefined, { denied: ["drivers:edit", "drivers:show", "trips:list"] });

    expect(await screen.findByRole("link", { name: "Nguyễn Văn An" })).toHaveAttribute("href", "/driver-profiles/driver-1");
    expect(await screen.findByText(/không có giờ ra\./)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Thêm ca làm|Nhập giờ/ })).not.toBeInTheDocument();
  });

  it("một phần ca làm tải lỗi thì vẫn hiện số tổng và cho thử lại", async () => {
    vi.mocked(driverAttendanceApi.getDriverTimeline).mockRejectedValue(serverError());
    await show();

    expect(await screen.findByText("Chưa tải được ca làm của 1 tài xế.")).toBeInTheDocument();
    expect(screen.getByText("9 giờ 30")).toBeInTheDocument();
    vi.mocked(driverAttendanceApi.getDriverTimeline).mockResolvedValue(timelineFixture([shiftFixture()]));
    fireEvent.click(screen.getAllByRole("button", { name: "Thử lại" }).at(-1) as HTMLElement);
    expect(await screen.findByRole("button", { name: "8 giờ" })).toBeInTheDocument();
  });

  it("tải lỗi cả bảng thì có nút thử lại", async () => {
    vi.mocked(driverAttendanceApi.getOverview).mockRejectedValue(serverError());
    await show();

    const retry = await screen.findByRole("button", { name: "Thử lại" });
    vi.mocked(driverAttendanceApi.getOverview).mockResolvedValue(paged([row]));
    fireEvent.click(retry);
    await waitFor(() => expect(screen.getByRole("link", { name: "Nguyễn Văn An" })).toBeInTheDocument());
  });
});
