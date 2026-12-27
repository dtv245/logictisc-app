/** Cách ghi ngày, giờ, vị trí và giấy tờ của tài xế theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import { useTruckFormat } from "@/hooks/trucks/useTruckFormat";
import type { DriverDay } from "@/utils/dashboard/today";
import type { DriverExpiringType, DriverOperationalStatusView } from "@/types/drivers/driver-profile.types";
import type { PaperDue } from "@/utils/drivers/driverPapers";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { shortDuration } from "@/utils/loads/loadListRow";

export const useDriverFormat = () => {
  const { i18n, t } = useTranslation();
  const { clock } = useFleetFormat();
  const { place } = useTruckFormat();

  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    const duration = (minutes: number) => {
      // Tổng giờ của cả tuần vẫn ghi bằng giờ, không đổi thành ngày.
      if (minutes >= 24 * 60) {
        const values = { hours: Math.floor(minutes / 60), minutes: Math.round(minutes % 60) };
        return t(`loadList.duration.${values.minutes === 0 ? "hours" : "hoursMinutes"}`, values);
      }
      const { key, values } = shortDuration(Math.round(minutes));
      return t(`loadList.duration.${key}`, values);
    };
    return {
      clock,
      date: (value: string) => formatDateOnly(value, { locale }),
      duration,
      /** "Còn 19 ngày", "Quá hạn 4 ngày". */
      due: ({ days, state }: PaperDue) => t(`drivers.paper.state.${state}`, { count: days }),
      paperName: (type: DriverExpiringType) => t(`drivers.paper.${type}`),
      place,
      /** Nơi điện thoại tài xế báo gần nhất. */
      phonePlace: (status: DriverOperationalStatusView | null | undefined) =>
        status?.lastKnownAt && status.lastKnownLatitude != null && status.lastKnownLongitude != null
          ? t("drivers.quick.placeAt", {
              place: place({
                currentLocationLatitude: Number(status.lastKnownLatitude),
                currentLocationLongitude: Number(status.lastKnownLongitude),
              }),
              time: clock(status.lastKnownAt),
            })
          : null,
      /** "Vào ca 07:30", "Đang nghỉ giữa ca", "Đã xong ca". */
      shift: ({ row }: DriverDay) => {
        if (row.activeShiftStatus === "ON_BREAK") return t("drivers.today.onBreak");
        if (row.activeShiftCheckInAt) return t("drivers.today.checkedIn", { time: clock(row.activeShiftCheckInAt) });
        return t(`drivers.today.${row.completedShifts > 0 ? "finished" : "absent"}`);
      },
    };
  }, [clock, i18n, place, t]);
};
