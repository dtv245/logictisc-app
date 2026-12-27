/** Các ca làm của một tài xế trong một khoảng ngày, và việc ghi, sửa, hủy ca thay tài xế. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import type { AttendanceShiftView, ManualShiftRequest } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, type AttendanceDateRange } from "@/utils/drivers/attendance";

export const useDriverShifts = (driverId: string, { from, to }: AttendanceDateRange) => {
  const { tenant } = useCurrentTenant();
  return useQuery({
    keepPreviousData: true,
    queryFn: ({ signal }) =>
      driverAttendanceApi.getDriverTimeline(driverId, { from, timezone: ATTENDANCE_TIME_ZONE, to }, signal),
    queryKey: ["drivers", "shifts", tenant?.tenantKey ?? "tenant", driverId, from, to],
    retry: false,
  });
};

export type ShiftChange =
  /** Có `shift` là sửa ca đó, không có là ghi ca mới. */
  | { body: ManualShiftRequest; shift?: AttendanceShiftView }
  | { reason: string; shift: AttendanceShiftView };

export const useShiftMutation = (driverId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: ShiftChange) => {
      if (!("body" in change)) return driverAttendanceApi.voidShift(driverId, change.shift.id, { reason: change.reason });
      const { body, shift } = change;
      return shift
        ? driverAttendanceApi.updateShift(driverId, shift.id, { ...body, expectedVersion: shift.version })
        : driverAttendanceApi.createManualShift(driverId, body);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["drivers"] }),
  });
};
