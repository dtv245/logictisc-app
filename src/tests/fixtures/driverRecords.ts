/** Ca làm và chuyến mẫu cho kiểm thử hồ sơ tài xế. */
import type { AttendanceShiftView, DriverAttendanceTimelineView } from "@/types/drivers/driver-attendance.types";
import type { Trip } from "@/types/trips/trip.types";

export const shiftFixture = (extra: Partial<AttendanceShiftView> = {}): AttendanceShiftView => ({
  id: "shift-1",
  driverId: "driver-1",
  workDate: "2026-12-16",
  status: "COMPLETED",
  source: "DRIVER_SELF",
  checkInAt: "2026-12-16T01:00:00Z",
  checkInLatitude: null,
  checkInLongitude: null,
  checkInLocation: "Kho A",
  checkInNote: null,
  checkOutAt: "2026-12-16T09:00:00Z",
  checkOutLatitude: null,
  checkOutLongitude: null,
  checkOutLocation: "Kho B",
  checkOutNote: "Ca cũ",
  truckId: null,
  truckNumber: null,
  tripId: null,
  grossMinutes: 510,
  breakMinutes: 30,
  netWorkMinutes: 480,
  regularMinutes: 480,
  overtimeMinutes: 0,
  standardShiftMinutes: 480,
  elapsedMinutes: null,
  isAdjusted: false,
  version: 3,
  breaks: [],
  adjustments: [],
  ...extra,
});

export const timelineFixture = (shifts: AttendanceShiftView[]): DriverAttendanceTimelineView => ({
  activeShift: null,
  driverId: "driver-1",
  driverName: "Nguyễn Văn An",
  fromDate: "2026-12-14",
  shifts,
  summary: {
    activeShifts: 0,
    completedShifts: shifts.length,
    totalBreakMinutes: 0,
    totalGrossMinutes: 0,
    totalNetWorkMinutes: shifts.reduce((sum, { netWorkMinutes }) => sum + netWorkMinutes, 0),
    totalOvertimeMinutes: 0,
    totalRegularMinutes: 0,
    totalShifts: shifts.length,
  },
  timezone: "Asia/Ho_Chi_Minh",
  toDate: "2026-12-20",
});

export const tripFixture = (extra: Partial<Trip> = {}): Trip =>
  ({ id: "trip-1", number: 38, name: "Bắc Nam", status: "COMPLETED", truckId: "truck-1", ...extra }) as Trip;
