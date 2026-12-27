/** Cách ghi số liệu của một đơn: đổi dặm, pound, ft³ sang km, kg, m³ và theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { translateOptional } from "@/locales";
import type { Load } from "@/types/loads/load.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney } from "@/utils/formatters/money";
import { cubicFeetToCubicMeters, lbsToKg, milesToKm } from "@/utils/loads/loadUnits";

const DAY: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit" };
const TIME: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };

export const useLoadFormat = () => {
  const { i18n, t } = useTranslation();

  return useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    const number = (value: number, maximumFractionDigits = 0) => value.toLocaleString(locale, { maximumFractionDigits });
    const known = (group: "types" | "sources", value: string) =>
      translateOptional(i18n, (key) => t(key), `loadList.${group}.${value.toUpperCase()}`, value);
    const time = (value: string) => formatDateTime(value, { locale, format: TIME });
    // Ghép tay ngày và giờ vì `Intl` đảo thứ tự (giờ trước ngày) ở tiếng Việt.
    const day = (value: string) => formatDateTime(value, { locale, format: DAY }).replace("-", "/");
    const dayTime = (value: string) => `${day(value)} ${time(value)}`;
    /** Tiền Việt không kèm đơn vị để bảng gọn; tiền khác luôn kèm đơn vị để không đọc nhầm. */
    const amount = (value: number, currency?: string | null) =>
      !currency || currency === "VND" ? number(value) : formatMoney(value, { currency, locale });

    return {
      amount,
      dayTime,
      /** Giờ giao: cùng ngày lấy thì chỉ ghi giờ. */
      deliveryTime: ({ requestedDeliveryDate: delivery, requestedPickupDate: pickup }: Load) =>
        delivery && (pickup && day(pickup) === day(delivery) ? time(delivery) : dayTime(delivery)),
      distance: ({ distance }: Load) => (distance ? number(milesToKm(distance)) : null),
      fee: ({ deliveryCostAmount: cost, deliveryCostCurrency: currency }: Load) => (cost ? amount(cost, currency) : null),
      money: (value: number, currency: string) => formatMoney(value, { currency, locale }),
      number,
      source: ({ source }: Load) => known("sources", source),
      sourceName: (code: string) => known("sources", code),
      type: ({ type }: Load) => known("types", type),
      typeName: (code: string) => known("types", code),
      volume: ({ volumeCuft }: Load) => (volumeCuft ? `${number(cubicFeetToCubicMeters(volumeCuft), 1)} m³` : null),
      weight: ({ weightLbs }: Load) => (weightLbs ? `${number(lbsToKg(weightLbs))} kg` : null),
    };
  }, [i18n, t]);
};
