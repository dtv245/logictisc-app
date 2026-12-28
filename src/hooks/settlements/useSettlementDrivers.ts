/**
 * Tài xế để chọn khi lọc hoặc tính quyết toán. Vai lương và kế toán không đọc được danh sách tài xế,
 * nên lấy tên từ bảng chấm công, không có quyền đó nữa thì từ các quyết toán đã lập.
 */
import { useCan, useList } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useSettlements } from "@/hooks/settlements/settlement.query";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import { ATTENDANCE_TIME_ZONE, formatDateInZone } from "@/utils/drivers/attendance";

const LIMIT = 100;

export interface DriverChoice {
  label: string;
  value: string;
}

const uniqueChoices = (choices: readonly { id: string; name?: string | null }[]): DriverChoice[] =>
  [...new Map(choices.flatMap(({ id, name }) => (name?.trim() ? [[id, name.trim()] as const] : [])))]
    .map(([value, label]) => ({ label, value }))
    .sort((left, right) => left.label.localeCompare(right.label, "vi"));

export const useSettlementDrivers = () => {
  const { tenant } = useCurrentTenant();
  const driverAccess = useCan({ action: "list", resource: "drivers" });
  const attendanceAccess = useCan({ action: "ATTENDANCE_VIEW", resource: "drivers" });
  const isChecking = driverAccess.isLoading || attendanceAccess.isLoading;
  const canList = driverAccess.data?.can === true;
  const canSeeAttendance = !canList && attendanceAccess.data?.can === true;
  const isLimited = !isChecking && !canList && !canSeeAttendance;

  const drivers = useList<DriverDirectoryItem>({
    errorNotification: false,
    pagination: { current: 1, pageSize: LIMIT },
    queryOptions: { enabled: canList },
    resource: "drivers",
  });
  const today = formatDateInZone(new Date(), ATTENDANCE_TIME_ZONE);
  const attendance = useQuery({
    enabled: canSeeAttendance,
    queryFn: ({ signal }) =>
      driverAttendanceApi.getOverview({ from: today, page: 1, pageSize: LIMIT, timezone: ATTENDANCE_TIME_ZONE, to: today }, signal),
    queryKey: ["drivers", "settlement-choices", tenant?.tenantKey, today],
    retry: false,
  });
  const settled = useSettlements({}, { enabled: isLimited });

  const choices = canList
    ? uniqueChoices((drivers.data?.data ?? []).map((driver) => ({ id: driver.id, name: [driver.firstName, driver.lastName].filter(Boolean).join(" ") })))
    : canSeeAttendance
      ? uniqueChoices((attendance.data?.items ?? []).map(({ driverId, driverName }) => ({ id: driverId, name: driverName })))
      : uniqueChoices(settled.settlements.map(({ driverId, driverName }) => ({ id: driverId, name: driverName })));
  return {
    choices,
    isLoading: isChecking || (canList ? drivers.isLoading : canSeeAttendance ? attendance.isLoading : settled.isLoading),
    /** Chỉ thấy những tài xế đã có quyết toán. */
    isLimited,
  };
};
