/** Các ca tài xế quên chấm giờ ra, của cả đội, để sửa trước khi tính lương. */
import { useQuery } from "@tanstack/react-query";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, addDays, formatDateInZone } from "@/utils/drivers/attendance";
import { isCheckOutForgotten } from "@/utils/drivers/shiftState";

/** Ca mở lâu hơn chừng này ngày thì đã qua kỳ lương, xem ở hồ sơ tài xế. */
const LOOK_BACK_DAYS = 62;

export interface ForgottenShift {
  driverId: string;
  driverName: string;
  shift: AttendanceShiftView;
}

const findForgottenShifts = async (signal?: AbortSignal): Promise<ForgottenShift[]> => {
  const today = formatDateInZone(new Date(), ATTENDANCE_TIME_ZONE);
  const range = { from: addDays(today, -LOOK_BACK_DAYS), timezone: ATTENDANCE_TIME_ZONE, to: today };
  const open = await Promise.all(
    (["OPEN", "ON_BREAK"] as const).map((status) =>
      driverAttendanceApi.getOverview({ ...range, page: 1, pageSize: 100, status }, signal)),
  );
  const forgotten = open
    .flatMap(({ items }) => items)
    .filter(({ activeShiftCheckInAt }) => activeShiftCheckInAt && isCheckOutForgotten(activeShiftCheckInAt, Date.now()));
  const timelines = await Promise.all(
    forgotten.map(({ activeShiftCheckInAt, driverId }) => {
      const day = formatDateInZone(activeShiftCheckInAt ?? "", ATTENDANCE_TIME_ZONE);
      return driverAttendanceApi.getDriverTimeline(driverId, { from: day, timezone: ATTENDANCE_TIME_ZONE, to: day }, signal);
    }),
  );
  return timelines
    .flatMap(({ activeShift, driverId, driverName }) => (activeShift ? [{ driverId, driverName: driverName ?? "", shift: activeShift }] : []))
    .sort((left, right) => left.shift.checkInAt.localeCompare(right.shift.checkInAt));
};

export const useForgottenShifts = () => {
  const { tenant } = useCurrentTenant();
  return useQuery({
    queryFn: ({ signal }) => findForgottenShifts(signal),
    queryKey: ["drivers", "forgotten-shifts", tenant?.tenantKey ?? "tenant"],
    retry: false,
  });
};
