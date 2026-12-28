/** Giờ làm của một tài xế: các ca của tuần này và của tháng này. */
import { useQuery } from "@tanstack/react-query";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useMinuteClock } from "@/hooks/ui/useMinuteClock";
import { ATTENDANCE_TIME_ZONE, formatDateInZone, resolvePresetRange } from "@/utils/drivers/attendance";

const REFRESH_MS = 60_000;

export const useDriverHours = (driverId: string, enabled: boolean) => {
  const { tenant } = useCurrentTenant();
  const today = formatDateInZone(new Date(useMinuteClock()), ATTENDANCE_TIME_ZONE);
  const query = useQuery({
    enabled,
    queryFn: async ({ signal }) => {
      const now = new Date();
      const range = (preset: "thisMonth" | "thisWeek") => ({
        ...resolvePresetRange(preset, ATTENDANCE_TIME_ZONE, now),
        timezone: ATTENDANCE_TIME_ZONE,
      });
      const [week, month] = await Promise.all([
        driverAttendanceApi.getDriverTimeline(driverId, range("thisWeek"), signal),
        driverAttendanceApi.getDriverTimeline(driverId, range("thisMonth"), signal),
      ]);
      return { month, week };
    },
    queryKey: ["drivers", "hours", tenant?.tenantKey ?? "tenant", driverId, today],
    refetchInterval: REFRESH_MS,
    retry: false,
  });

  return {
    ...query,
    todayShift: query.data?.week.shifts.find(({ status, workDate }) => workDate === today && status !== "VOIDED"),
  };
};

export type DriverHours = ReturnType<typeof useDriverHours>;
