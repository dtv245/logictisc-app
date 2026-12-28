/** Cách ghi ngày và tiền của khách theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";

export const useCustomerFormat = () => {
  const { i18n } = useTranslation();
  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    /** Ngày của một thời điểm, theo múi giờ của trình duyệt. */
    const instantDay = (value?: string | null) =>
      value ? formatDateTime(value, { format: { day: "2-digit", month: "2-digit", year: "numeric" }, locale }) : "—";
    return {
      /** Ngày trên lịch, ví dụ hạn trả. */
      date: (value?: string | null) => (value ? formatDateOnly(value, { locale }) : "—"),
      instantDay,
      /** Ngày có năm rồi tới giờ, cho chứng từ có thể cũ hơn một năm. */
      instantTime: (value?: string | null) =>
        value
          ? `${instantDay(value)} ${formatDateTime(value, { format: { hour: "2-digit", hour12: false, minute: "2-digit" }, locale })}`
          : "—",
      money: (amount: number, currency: string) => formatMoney(amount, { currency, locale }),
      number: (value: number) => value.toLocaleString(locale),
    };
  }, [i18n.language]);
};
