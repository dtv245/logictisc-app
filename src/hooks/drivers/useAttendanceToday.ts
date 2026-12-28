/** Chấm công hôm nay của cả đội, dùng chung cho Tổng quan và danh sách tài xế. */
import { useQuery } from "@tanstack/react-query";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useMinuteClock } from "@/hooks/ui/useMinuteClock";
import { ATTENDANCE_TIME_ZONE, formatDateInZone } from "@/utils/drivers/attendance";

const REFRESH_MS = 60_000;

export const useAttendanceToday = (enabled: boolean) => {
  const { tenant } = useCurrentTenant();
  const today = formatDateInZone(new Date(useMinuteClock()), ATTENDANCE_TIME_ZONE);
  return useQuery({
    enabled,
    queryFn: ({ signal }) =>
      driverAttendanceApi.getOverview(
        { from: today, page: 1, pageSize: 100, timezone: ATTENDANCE_TIME_ZONE, to: today },
        signal,
      ),
    queryKey: ["drivers", "attendance-overview", tenant?.tenantKey ?? "tenant", today],
    refetchInterval: REFRESH_MS,
    retry: false,
  });
};
