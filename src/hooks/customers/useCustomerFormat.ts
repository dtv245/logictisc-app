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
    return {
      /** Ngày trên lịch, ví dụ hạn trả. */
      date: (value?: string | null) => (value ? formatDateOnly(value, { locale }) : "—"),
      /** Ngày của một thời điểm, theo múi giờ của trình duyệt. */
      instantDay: (value?: string | null) =>
        value ? formatDateTime(value, { format: { day: "2-digit", month: "2-digit", year: "numeric" }, locale }) : "—",
      money: (amount: number, currency: string) => formatMoney(amount, { currency, locale }),
      number: (value: number) => value.toLocaleString(locale),
    };
  }, [i18n.language]);
};
