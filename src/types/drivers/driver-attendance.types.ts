export type AttendanceShiftStatus = "OPEN" | "ON_BREAK" | "COMPLETED" | "VOIDED";
export type AttendanceShiftSource = "DRIVER_SELF" | "ADMIN_MANUAL";
export type AttendanceBreakType = "MEAL" | "REST" | "FUEL" | "OTHER";
export type AttendanceAdjustmentType = "EDIT_TIME" | "MANUAL_SHIFT" | "VOID_SHIFT";
export type AttendanceAdjustmentStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AttendanceDecimal = number | string | null;

export interface AttendanceBreakView {
  id: string;
  breakType: AttendanceBreakType;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number | null;
  latitude: AttendanceDecimal;
  longitude: AttendanceDecimal;
  note: string | null;
  open: boolean;
}

export interface AttendanceAdjustmentView {
  id: string;
  shiftId: string | null;
  driverId: string;
  driverName: string | null;
  shiftWorkDate: string | null;
  requestType: AttendanceAdjustmentType;
  status: AttendanceAdjustmentStatus;
  previousCheckInAt: string | null;
  previousCheckOutAt: string | null;
  previousBreakMinutes: number | null;
  requestedCheckInAt: string | null;
  requestedCheckOutAt: string | null;
  requestedBreakMinutes: number | null;
  reason: string;
  requestedBy: string | null;
  requestedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string | null;
}

export interface AttendanceShiftView {
  id: string;
  driverId: string | null;
  workDate: string;
  status: AttendanceShiftStatus;
  source: AttendanceShiftSource;
  checkInAt: string;
  checkInLatitude: AttendanceDecimal;
  checkInLongitude: AttendanceDecimal;
  checkInLocation: string | null;
  checkInNote: string | null;
  checkOutAt: string | null;
  checkOutLatitude: AttendanceDecimal;
  checkOutLongitude: AttendanceDecimal;
  checkOutLocation: string | null;
  checkOutNote: string | null;
  truckId: string | null;
  truckNumber: string | null;
  tripId: string | null;
  grossMinutes: number;
  breakMinutes: number;
  netWorkMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  standardShiftMinutes: number;
  elapsedMinutes: number | null;
  isAdjusted: boolean;
  version: number;
  breaks: AttendanceBreakView[];
  adjustments: AttendanceAdjustmentView[];
}

export interface AttendanceSummaryView {
  totalShifts: number;
  completedShifts: number;
  activeShifts: number;
  totalGrossMinutes: number;
  totalBreakMinutes: number;
  totalNetWorkMinutes: number;
  totalRegularMinutes: number;
  totalOvertimeMinutes: number;
  pendingAdjustments: number;
}

export interface DriverAttendanceTimelineView {
  driverId: string;
  driverName: string | null;
  fromDate: string;
  toDate: string;
  timezone: string;
  activeShift: AttendanceShiftView | null;
  summary: AttendanceSummaryView;
  shifts: AttendanceShiftView[];
}

export interface DriverAttendanceOverviewRowView {
  driverId: string;
  driverName: string | null;
  totalShifts: number;
  completedShifts: number;
  activeShifts: number;
  totalGrossMinutes: number;
  totalBreakMinutes: number;
  totalNetWorkMinutes: number;
  totalRegularMinutes: number;
  totalOvertimeMinutes: number;
  activeShiftStatus: AttendanceShiftStatus | null;
  activeShiftCheckInAt: string | null;
  pendingAdjustments: number;
}

export interface CheckInRequest {
  latitude?: number;
  longitude?: number;
  location?: string;
  truckId?: string;
  tripId?: string;
  note?: string;
  timezone?: string;
}

export interface StartBreakRequest {
  breakType: AttendanceBreakType;
  latitude?: number;
  longitude?: number;
  note?: string;
}

export interface CheckOutRequest {
  latitude?: number;
  longitude?: number;
  location?: string;
  note?: string;
}

export interface CreateAttendanceAdjustmentRequest {
  shiftId?: string;
  requestType: AttendanceAdjustmentType;
  requestedCheckInAt?: string;
  requestedCheckOutAt?: string;
  requestedBreakMinutes?: number;
  reason: string;
}

export interface ManualShiftRequest {
  checkInAt: string;
  checkOutAt: string;
  breakMinutes?: number;
  truckId?: string;
  tripId?: string;
  checkInLocation?: string;
  checkOutLocation?: string;
  note?: string;
  timezone?: string;
  reason: string;
}

export interface UpdateShiftRequest extends ManualShiftRequest {
  expectedVersion: number;
}

export interface VoidShiftRequest {
  reason: string;
}

export interface ApproveAdjustmentRequest {
  reviewNote?: string;
}

export interface RejectAdjustmentRequest {
  reviewNote: string;
}

export interface AttendanceRangeQuery {
  from?: string;
  to?: string;
  timezone?: string;
}

export interface AttendanceOverviewQuery extends AttendanceRangeQuery {
  driverId?: string;
  status?: AttendanceShiftStatus;
  page?: number;
  pageSize?: number;
}

export interface AttendanceAdjustmentsQuery {
  status?: AttendanceAdjustmentStatus;
  driverId?: string;
  page?: number;
  pageSize?: number;
}

export type AttendanceRangePreset = "today" | "last7Days" | "thisWeek" | "thisMonth" | "custom";
