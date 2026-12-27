/** Cách ghi ngày, giờ và tình trạng của một ca làm theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useDriverFormat } from "@/hooks/drivers/useDriverFormat";
import type { AttendanceBreakView, AttendanceShiftView } from "@/types/drivers/driver-attendance.types";
import { ATTENDANCE_TIME_ZONE, formatTimeInZone } from "@/utils/drivers/attendance";
import type { AttendancePeriod } from "@/utils/drivers/attendancePeriod";
import { SHIFT_TONES, shiftState } from "@/utils/drivers/shiftState";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export const useShiftText = () => {
  const { i18n, t } = useTranslation();
  const { date, duration } = useDriverFormat();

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
      /** "21/12 đến 27/12/2026", hoặc "Tháng 12 năm 2026" khi xem theo tháng. */
      period: ({ from, to, unit }: AttendancePeriod) => {
        const start = new Date(`${from}T00:00:00`);
        if (unit === "week") {
          return t("driverAttendance.team.period", {
            // Tiếng Việt ghi ngày tháng bằng gạch chéo như mọi chỗ khác, không phải "21-12".
            from: start.toLocaleDateString(locale, { day: "2-digit", month: "2-digit" }).replace("-", "/"),
            to: date(to),
          });
        }
        const month = start.toLocaleDateString(locale, { month: "long", year: "numeric" });
        return `${month.charAt(0).toUpperCase()}${month.slice(1)}`;
      },
      status: (shift: AttendanceShiftView) => {
        const state = shiftState(shift, new Date());
        return { label: t(`driverAttendance.state.${state}`), tone: SHIFT_TONES[state] };
      },
      time,
      /** "T2 21", tiêu đề cột ngày của bảng công. */
      weekday: (day: string) => {
        const value = new Date(`${day}T00:00:00`);
        const name = value.toLocaleDateString(locale, { weekday: locale.startsWith("vi") ? "narrow" : "short" });
        return `${name} ${value.getDate()}`;
      },
    };
  }, [date, duration, i18n.language, t]);
};
