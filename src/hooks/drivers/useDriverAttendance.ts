import { useCallback } from "react";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useDriverProfileRequest } from "@/hooks/drivers/useDriverProfileRequest";
import type {
  AttendanceOverviewQuery,
  AttendanceShiftStatus,
  DriverAttendanceOverviewRowView,
} from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE } from "@/utils/drivers/attendance";

export interface DriverAttendanceOverviewParams {
  from: string;
  to: string;
  driverId?: string;
  status?: AttendanceShiftStatus;
  page: number;
  pageSize: number;
  timezone?: string;
}

export const useDriverAttendanceOverview = (params: DriverAttendanceOverviewParams) => {
  const { from, to, driverId, status, page, pageSize, timezone = ATTENDANCE_TIME_ZONE } = params;
  const load = useCallback(
    (signal: AbortSignal) => {
      const query: AttendanceOverviewQuery = {
        from,
        to,
        page,
        pageSize,
        timezone,
        ...(driverId ? { driverId } : {}),
        ...(status ? { status } : {}),
      };
      return driverAttendanceApi.getOverview(query, signal);
    },
    [driverId, from, page, pageSize, status, timezone, to],
  );
  return useDriverProfileRequest<{ items: DriverAttendanceOverviewRowView[]; totalItems: number; totalPages: number; currentPage: number; pageSize: number; hasNext?: boolean }>(load);
};
