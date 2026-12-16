import { getLogisticsApiClient } from "@/lib/apiClient";
import type { PagedResponse } from "@/types/api.types";
import type {
  ApproveAdjustmentRequest,
  AttendanceAdjustmentView,
  AttendanceAdjustmentsQuery,
  AttendanceOverviewQuery,
  AttendanceRangeQuery,
  AttendanceShiftView,
  AttendanceSummaryView,
  CheckInRequest,
  CheckOutRequest,
  CreateAttendanceAdjustmentRequest,
  DriverAttendanceOverviewRowView,
  DriverAttendanceTimelineView,
  ManualShiftRequest,
  RejectAdjustmentRequest,
  StartBreakRequest,
  UpdateShiftRequest,
  VoidShiftRequest,
} from "@/types/drivers/driver-attendance.types";

const requestConfig = (signal?: AbortSignal) => ({
  headers: { "Cache-Control": "no-store" },
  ...(signal ? { signal } : {}),
});

const compact = (query: object): Record<string, string | number | boolean> => {
  const result: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      result[key] = value;
    }
  }
  return result;
};

const getData = async <TData>(
  path: string,
  params?: object,
  signal?: AbortSignal,
): Promise<TData> => {
  const response = await getLogisticsApiClient().instance.get<TData>(path, {
    ...requestConfig(signal),
    ...(params ? { params: compact(params) } : {}),
  });
  return response.data;
};

const postData = async <TData, TRequest>(
  path: string,
  body: TRequest,
  signal?: AbortSignal,
): Promise<TData> => {
  const response = await getLogisticsApiClient().instance.post<TData>(path, body, requestConfig(signal));
  return response.data;
};

const putData = async <TData, TRequest>(
  path: string,
  body: TRequest,
  signal?: AbortSignal,
): Promise<TData> => {
  const response = await getLogisticsApiClient().instance.put<TData>(path, body, requestConfig(signal));
  return response.data;
};

const driverPath = (driverId: string): string =>
  `/api/drivers/${encodeURIComponent(driverId)}`;

export const driverAttendanceApi = {
  getCurrent: (signal?: AbortSignal) =>
    getData<AttendanceShiftView | null>("/api/driver/me/attendance/current", undefined, signal),

  checkIn: (body: CheckInRequest = {}) =>
    postData<AttendanceShiftView, CheckInRequest>("/api/driver/me/attendance/check-in", body),

  startBreak: (body: StartBreakRequest) =>
    postData<AttendanceShiftView, StartBreakRequest>("/api/driver/me/attendance/breaks/start", body),

  endBreak: () =>
    postData<AttendanceShiftView, Record<string, never>>("/api/driver/me/attendance/breaks/end", {}),

  checkOut: (body: CheckOutRequest = {}) =>
    postData<AttendanceShiftView, CheckOutRequest>("/api/driver/me/attendance/check-out", body),

  getMyTimeline: (query: AttendanceRangeQuery, signal?: AbortSignal) =>
    getData<DriverAttendanceTimelineView>("/api/driver/me/attendance/timeline", query, signal),

  submitMyAdjustment: (body: CreateAttendanceAdjustmentRequest) =>
    postData<AttendanceAdjustmentView, CreateAttendanceAdjustmentRequest>(
      "/api/driver/me/attendance/adjustments",
      body,
    ),

  listMyAdjustments: (query: { page?: number; pageSize?: number }, signal?: AbortSignal) =>
    getData<PagedResponse<AttendanceAdjustmentView>>(
      "/api/driver/me/attendance/adjustments",
      query,
      signal,
    ),

  getDriverTimeline: (driverId: string, query: AttendanceRangeQuery, signal?: AbortSignal) =>
    getData<DriverAttendanceTimelineView>(
      `${driverPath(driverId)}/attendance/timeline`,
      query,
      signal,
    ),

  getDriverSummary: (driverId: string, query: AttendanceRangeQuery, signal?: AbortSignal) =>
    getData<AttendanceSummaryView>(
      `${driverPath(driverId)}/attendance/summary`,
      query,
      signal,
    ),

  createManualShift: (driverId: string, body: ManualShiftRequest) =>
    postData<AttendanceShiftView, ManualShiftRequest>(
      `${driverPath(driverId)}/attendance/shifts`,
      body,
    ),

  updateShift: (driverId: string, shiftId: string, body: UpdateShiftRequest) =>
    putData<AttendanceShiftView, UpdateShiftRequest>(
      `${driverPath(driverId)}/attendance/shifts/${encodeURIComponent(shiftId)}`,
      body,
    ),

  voidShift: (driverId: string, shiftId: string, body: VoidShiftRequest) =>
    postData<AttendanceShiftView, VoidShiftRequest>(
      `${driverPath(driverId)}/attendance/shifts/${encodeURIComponent(shiftId)}/void`,
      body,
    ),

  getOverview: (query: AttendanceOverviewQuery, signal?: AbortSignal) =>
    getData<PagedResponse<DriverAttendanceOverviewRowView>>(
      "/api/drivers/attendance/overview",
      query,
      signal,
    ),

  listAdjustments: (query: AttendanceAdjustmentsQuery, signal?: AbortSignal) =>
    getData<PagedResponse<AttendanceAdjustmentView>>(
      "/api/drivers/attendance/adjustments",
      query,
      signal,
    ),

  approveAdjustment: (adjustmentId: string, body: ApproveAdjustmentRequest = {}) =>
    postData<AttendanceAdjustmentView, ApproveAdjustmentRequest>(
      `/api/drivers/attendance/adjustments/${encodeURIComponent(adjustmentId)}/approve`,
      body,
    ),

  rejectAdjustment: (adjustmentId: string, body: RejectAdjustmentRequest) =>
    postData<AttendanceAdjustmentView, RejectAdjustmentRequest>(
      `/api/drivers/attendance/adjustments/${encodeURIComponent(adjustmentId)}/reject`,
      body,
    ),
};
