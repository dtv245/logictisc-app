import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DriverAttendanceTimeline } from "@/components/drivers/attendance/DriverAttendanceTimeline";
import type { DriverAttendanceTimelineView } from "@/types/drivers/driver-attendance.types";

const timelineFixture = (): DriverAttendanceTimelineView => ({
  driverId: "driver-1",
  driverName: "Nguyễn Văn A",
  fromDate: "2026-12-10",
  toDate: "2026-12-16",
  timezone: "Asia/Ho_Chi_Minh",
  activeShift: null,
  summary: {
    totalShifts: 1,
    completedShifts: 1,
    activeShifts: 0,
    totalGrossMinutes: 570,
    totalBreakMinutes: 60,
    totalNetWorkMinutes: 510,
    totalRegularMinutes: 480,
    totalOvertimeMinutes: 30,
  },
  shifts: [
    {
      id: "shift-1",
      driverId: "driver-1",
      workDate: "2026-12-16",
      status: "COMPLETED",
      source: "DRIVER_SELF",
      checkInAt: "2026-12-16T01:00:00Z",
      checkInLatitude: 10.762622,
      checkInLongitude: 106.660172,
      checkInLocation: "Kho A",
      checkInNote: null,
      checkOutAt: "2026-12-16T10:30:00Z",
      checkOutLatitude: null,
      checkOutLongitude: null,
      checkOutLocation: "Kho B",
      checkOutNote: null,
      truckId: "truck-1",
      truckNumber: "TRK-01",
      tripId: null,
      grossMinutes: 570,
      breakMinutes: 60,
      netWorkMinutes: 510,
      regularMinutes: 480,
      overtimeMinutes: 30,
      standardShiftMinutes: 480,
      elapsedMinutes: null,
      isAdjusted: true,
      version: 2,
      breaks: [
        {
          id: "break-1",
          breakType: "MEAL",
          startedAt: "2026-12-16T05:00:00Z",
          endedAt: "2026-12-16T06:00:00Z",
          durationMinutes: 60,
          latitude: null,
          longitude: null,
          note: "Ăn trưa",
          open: false,
        },
      ],
      adjustments: [],
    },
  ],
});

describe("DriverAttendanceTimeline", () => {
  it("renders work, break and overtime segments with status and actions", () => {
    const onEditShift = vi.fn();
    const onVoidShift = vi.fn();
    render(
      <DriverAttendanceTimeline
        canManage
        timeline={timelineFixture()}
        onEditShift={onEditShift}
        onVoidShift={onVoidShift}
      />,
    );

    expect(screen.getByTestId("driver-attendance-timeline")).toBeInTheDocument();
    expect(screen.getByText("Đã hoàn thành")).toBeInTheDocument();
    expect(screen.getByText("Đã điều chỉnh")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Làm việc/ }).length).toBe(2);
    expect(screen.getAllByRole("button", { name: /Nghỉ/ }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("button", { name: /Tăng ca/ }).length).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: "Sửa ca" }));
    expect(onEditShift).toHaveBeenCalledTimes(1);
    expect(onEditShift.mock.calls[0][0].id).toBe("shift-1");

    fireEvent.click(screen.getByRole("button", { name: "Hủy ca" }));
    expect(onVoidShift).toHaveBeenCalledTimes(1);
  });

  it("keeps the edit history of a shift readable, with no review action on an old pending request", async () => {
    const timeline = timelineFixture();
    timeline.shifts[0]!.adjustments = [{
      id: "adjustment-1",
      shiftId: "shift-1",
      driverId: "driver-1",
      driverName: "Nguyễn Văn A",
      shiftWorkDate: "2026-12-16",
      requestType: "EDIT_TIME",
      status: "PENDING",
      previousCheckInAt: "2026-12-16T01:00:00Z",
      previousCheckOutAt: "2026-12-16T10:30:00Z",
      previousBreakMinutes: 60,
      requestedCheckInAt: "2026-12-16T01:30:00Z",
      requestedCheckOutAt: "2026-12-16T10:30:00Z",
      requestedBreakMinutes: 60,
      reason: "Quên check-in",
      requestedBy: "driver-1",
      requestedAt: "2026-12-16T11:00:00Z",
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: null,
      createdAt: null,
    }];
    render(<DriverAttendanceTimeline canManage timeline={timeline} onEditShift={vi.fn()} onVoidShift={vi.fn()} />);

    fireEvent.click(screen.getAllByRole("button", { name: /Làm việc/ })[0]!);

    expect(await screen.findByText("Lịch sử điều chỉnh")).toBeInTheDocument();
    expect(screen.getByText("Quên check-in")).toBeInTheDocument();
    expect(screen.getByText("Chờ duyệt")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /yêu cầu/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Sửa ca" })).toHaveLength(2);
  });

  it("renders an empty state when there are no shifts", () => {
    const timeline = timelineFixture();
    timeline.shifts = [];
    timeline.summary.totalShifts = 0;
    render(<DriverAttendanceTimeline timeline={timeline} />);
    expect(screen.getByText("Chưa có ca chấm công trong khoảng thời gian này.")).toBeInTheDocument();
  });
});
