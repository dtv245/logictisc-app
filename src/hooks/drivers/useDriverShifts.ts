/** Các ca làm của một tài xế trong một khoảng ngày, và việc ghi, sửa, hủy ca thay tài xế. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { AttendanceShiftView, ManualShiftRequest } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, type AttendanceDateRange } from "@/utils/drivers/attendance";

export const driverShiftsQuery = (tenantKey: string | undefined, driverId: string, { from, to }: AttendanceDateRange) => ({
  queryFn: ({ signal }: { signal?: AbortSignal }) =>
    driverAttendanceApi.getDriverTimeline(driverId, { from, timezone: ATTENDANCE_TIME_ZONE, to }, signal),
  queryKey: ["drivers", "shifts", tenantKey ?? "tenant", driverId, from, to],
  retry: false,
});

export const useDriverShifts = (driverId: string, range: AttendanceDateRange) => {
  const { tenant } = useCurrentTenant();
  return useQuery({ ...driverShiftsQuery(tenant?.tenantKey, driverId, range), keepPreviousData: true });
};

export type ShiftChange = { driverId: string } & (
  /** Có `shift` là sửa ca đó, không có là ghi ca mới. */
  | { body: ManualShiftRequest; shift?: AttendanceShiftView }
  | { reason: string; shift: AttendanceShiftView }
);

export const useShiftMutation = () => {
  const client = useQueryClient();
  const [voidedShiftId, setVoidedShiftId] = useState<string>();
  const mutation = useMutation({
    mutationFn: async (change: ShiftChange) => {
      const { driverId } = change;
      if (!("body" in change)) return driverAttendanceApi.voidShift(driverId, change.shift.id, { reason: change.reason });
      const { body, shift } = change;
      if (shift?.status === "COMPLETED") {
        return driverAttendanceApi.updateShift(driverId, shift.id, { ...body, expectedVersion: shift.version });
      }
      // Backend không cho sửa ca chưa có giờ ra, nên hủy ca đó rồi ghi lại. Bấm lưu lần nữa thì không hủy hai lần.
      if (shift && shift.id !== voidedShiftId) {
        await driverAttendanceApi.voidShift(driverId, shift.id, { reason: body.reason });
        setVoidedShiftId(shift.id);
      }
      return driverAttendanceApi.createManualShift(driverId, body);
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["drivers"] }),
  });
  /** Ca cũ đã hủy nhưng ca thay cho nó chưa ghi được. */
  return { ...mutation, isHalfDone: mutation.isError && voidedShiftId !== undefined };
};
