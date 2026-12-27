/** Cách ghi số liệu trên màn Tổng quan theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import { REPORT_CURRENCY } from "@/utils/dashboard/reports";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";
import { shortDuration } from "@/utils/loads/loadListRow";
import { formatNotificationTime } from "@/utils/notifications/notificationTime";

const MILLION = 1_000_000;
const LONG_DAY: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", weekday: "long", year: "numeric" };
const SHORT_DAY: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", weekday: "long" };

export const useOverviewFormat = () => {
  const { i18n, t } = useTranslation();
  const fleet = useFleetFormat();

  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    const duration = (minutes: number) => {
      const { key, values } = shortDuration(Math.round(Math.abs(minutes)));
      return t(`loadList.duration.${key}`, values);
    };
    /** "Thứ Năm 24/12". */
    const shortDay = (time: number) =>
      new Intl.DateTimeFormat(locale, SHORT_DAY).format(new Date(time)).replace(",", "");
    return {
      ...fleet,
      date: (value: string) => formatDateOnly(value, { locale }),
      /** "Thứ Năm 24/12/2026". */
      dayOf: (time: number) =>
        new Intl.DateTimeFormat(locale, LONG_DAY).format(new Date(time)).replace(",", ""),
      days: (count: number) => t("loadList.duration.days", { days: count }),
      /** "thứ Năm 24/12", để đặt giữa câu. */
      dayInSentence: (time: number) => {
        const day = shortDay(time);
        return locale.startsWith("vi") ? day.charAt(0).toLowerCase() + day.slice(1) : day;
      },
      duration,
      /** Số tiền tính bằng triệu đồng, chưa kèm đơn vị. */
      millions: (amount: number) => fleet.number(amount / MILLION, Math.abs(amount) < 10 * MILLION ? 2 : 1),
      money: (amount: number) => formatMoney(amount, { currency: REPORT_CURRENCY, locale }),
      /** "4 phút trước", "13:02", "hôm qua 08:00", "21/12". */
      recent: (value: string, now: number) => formatNotificationTime(value, new Date(now), locale),
      shortDay,
      time: (value: number | string) => fleet.clock(new Date(value).toISOString()),
    };
  }, [fleet, i18n, t]);
};
