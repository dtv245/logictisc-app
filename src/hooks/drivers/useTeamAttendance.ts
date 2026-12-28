/** Công của cả đội trong một tuần hoặc một tháng; xem theo tuần thì kèm từng ca của mỗi tài xế. */
import { useQueries, useQuery } from "@tanstack/react-query";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { driverShiftsQuery } from "@/hooks/drivers/useDriverShifts";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { AttendanceShiftView, DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE } from "@/utils/drivers/attendance";
import type { AttendancePeriod } from "@/utils/drivers/attendancePeriod";

export const TEAM_PAGE_SIZE = 20;

export interface TeamAttendanceRow extends DriverAttendanceOverviewRowView {
  isError: boolean;
  /** Chưa có khi đang tải, tải lỗi hoặc đang xem theo tháng. */
  shifts?: AttendanceShiftView[];
}

export const useTeamAttendance = ({ from, to, unit }: AttendancePeriod, page: number) => {
  const { tenant } = useCurrentTenant();
  const overview = useQuery({
    queryFn: ({ signal }) =>
      driverAttendanceApi.getOverview({ from, page, pageSize: TEAM_PAGE_SIZE, timezone: ATTENDANCE_TIME_ZONE, to }, signal),
    queryKey: ["drivers", "team-attendance", tenant?.tenantKey ?? "tenant", from, to, page],
    retry: false,
  });
  const drivers = overview.data?.items ?? [];
  const timelines = useQueries({
    queries: unit === "week" ? drivers.map(({ driverId }) => driverShiftsQuery(tenant?.tenantKey, driverId, { from, to })) : [],
  });
  const failed = timelines.filter(({ isError }) => isError);

  return {
    error: overview.error,
    failedCount: failed.length,
    isError: overview.isError,
    isFetching: overview.isFetching || failed.some(({ isFetching }) => isFetching),
    isLoading: overview.isLoading,
    refetch: () => void (overview.isError ? overview.refetch() : Promise.all(failed.map(({ refetch }) => refetch()))),
    rows: drivers.map((driver, index): TeamAttendanceRow => ({
      ...driver,
      isError: timelines[index]?.isError ?? false,
      shifts: timelines[index]?.data?.shifts,
    })),
    total: overview.data?.totalItems ?? 0,
  };
};
