import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { DriverShiftsCard } from "@/components/drivers/attendance/DriverShiftsCard";
import { ApiHttpError } from "@/lib/httpError";
import { shiftFixture, timelineFixture } from "@/tests/fixtures/driverRecords";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";

vi.mock("@/api/drivers/driver-attendance.api", () => ({ driverAttendanceApi: { getDriverTimeline: vi.fn() } }));

const show = async (shifts: AttendanceShiftView[], canEdit = true) => {
  vi.mocked(driverAttendanceApi.getDriverTimeline).mockResolvedValue(timelineFixture(shifts));
  await renderWithRefine(<DriverShiftsCard canEdit={canEdit} driverId="driver-1" />);
};
const openMenu = async () => fireEvent.click(await screen.findByRole("button", { name: /Việc khác/ }));

describe("DriverShiftsCard", () => {
  beforeEach(() => vi.resetAllMocks());

  it("ghi giờ vào, giờ ra, giờ làm và tình trạng của từng ca", async () => {
    await show([shiftFixture()]);

    expect(await screen.findByText("Đủ công")).toBeInTheDocument();
    for (const text of ["08:00", "16:00", "30 phút", "8 giờ", "Kho A"]) expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("ca chưa có giờ ra thì ghi giờ ra hoặc hủy, không sửa thẳng", async () => {
    await show([shiftFixture({ checkOutAt: null, status: "OPEN" })]);

    expect(await screen.findByText("Chưa ra")).toBeInTheDocument();
    await openMenu();
    expect(await screen.findByRole("menuitem", { name: "Hủy ca" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Ghi giờ ra" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Sửa ca làm" })).not.toBeInTheDocument();
  });

  it("người chỉ xem không có nút ghi, sửa hay hủy", async () => {
    await show([shiftFixture()], false);
    await openMenu();

    expect(await screen.findByRole("menuitem", { name: "Xem chi tiết" })).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Thêm ca làm" })).not.toBeInTheDocument();
  });

  it("chi tiết ca có lịch sử sửa công, kể cả yêu cầu còn chờ duyệt", async () => {
    await show([shiftFixture({
      adjustments: [{ id: "a1", reason: "Quên chấm giờ vào", requestedAt: "2026-12-16T11:00:00Z", requestType: "EDIT_TIME", status: "PENDING" }] as never,
    })]);
    await openMenu();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Xem chi tiết" }));

    expect(await screen.findByText(/Quên chấm giờ vào/)).toHaveTextContent(/chờ duyệt/i);
  });

  it("không có ca nào thì nói rõ", async () => {
    await show([]);
    expect(await screen.findByText("Không có ca nào trong khoảng ngày này.")).toBeInTheDocument();
  });

  it("tải lỗi thì có nút thử lại", async () => {
    vi.mocked(driverAttendanceApi.getDriverTimeline).mockRejectedValueOnce(
      new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 }),
    );
    vi.mocked(driverAttendanceApi.getDriverTimeline).mockResolvedValue(timelineFixture([shiftFixture()]));
    await renderWithRefine(<DriverShiftsCard canEdit driverId="driver-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Đủ công")).toBeInTheDocument();
  });
});
