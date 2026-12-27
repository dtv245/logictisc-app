/** Cách ghi ngày, giờ và tình trạng của một ca làm theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { AttendanceBreakView, AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, formatTimeInZone } from "@/utils/drivers/attendance";
import { SHIFT_TONES, shiftState } from "@/utils/drivers/shiftState";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export const useShiftText = () => {
  const { i18n, t } = useTranslation();
  const { duration } = useDriverFormat();

  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    const time = (value: string) => formatTimeInZone(value, ATTENDANCE_TIME_ZONE, locale);
    return {
      /** "11:30 đến 12:00 nghỉ ăn". */
      breakTime: ({ breakType, endedAt, startedAt }: AttendanceBreakView) =>
        t("driverAttendance.details.break", {
          from: time(startedAt),
          to: endedAt ? time(endedAt) : t("driverAttendance.details.now"),
          type: t(`driverAttendance.breakType.${breakType}`).toLocaleLowerCase(),
        }),
      /** "Th 5, 24/12". */
      day: (workDate: string) =>
        new Date(`${workDate}T00:00:00`).toLocaleDateString(locale, { day: "2-digit", month: "2-digit", weekday: "short" }),
      duration,
      status: (shift: AttendanceShiftView) => {
        const state = shiftState(shift, new Date());
        return { label: t(`driverAttendance.state.${state}`), tone: SHIFT_TONES[state] };
      },
      time,
    };
  }, [duration, i18n.language, t]);
};
