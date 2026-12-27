/** Cách ghi kỳ lương, số tiền và số km của quyết toán theo ngôn ngữ đang chọn. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { usePayPeriods } from "@/hooks/settlements/settlement.query";
import type { DriverSettlementView, PayPeriodView } from "@/types/settlements/settlement.dto";
import { perKmFractionDigits } from "@/utils/drivers/driverPayPolicy";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { formatMoney, toMoneyDecimal, type MoneyValue } from "@/utils/formatters/money";
import { milesToKm } from "@/utils/loads/loadUnits";
import { perMileToPerKm } from "@/utils/payRateUnits";

type Amount = MoneyValue | null | undefined;

/** Số tiền backend trả, đọc không được thì coi như chưa có. */
const readAmount = (value: Amount) => {
  if (value === null || value === undefined || value === "") return undefined;
  try {
    return toMoneyDecimal(value);
  } catch {
    return undefined;
  }
};

export const useSettlementText = () => {
  const { i18n, t } = useTranslation();
  const { date, instantDay, number } = useCustomerFormat();
  const { payPeriods } = usePayPeriods();

  return useMemo(() => {
    const byId = new Map(payPeriods.map((period) => [period.id, period]));
    const periodText = ({ endDate, startDate }: PayPeriodView) =>
      t("driverSettlements.period", { from: date(startDate), to: date(endDate) });
    const locale = toIntlLocale(i18n.language);
    /** Giữ nguyên số thập phân backend trả, không đổi qua số thực. */
    const money = (value: Amount, currency?: string | null) => {
      const amount = readAmount(value);
      return amount && currency ? formatMoney(amount, { currency, locale }) : "—";
    };
    return {
      /** Khoản trừ ghi ngược dấu với số backend lưu. */
      deduction: (value: Amount, currency?: string | null) =>
        money(readAmount(value)?.negated(), currency),
      day: instantDay,
      driver: ({ driverName }: Pick<DriverSettlementView, "driverName">) => driverName?.trim() || t("driverSettlements.unknownDriver"),
      /** Số dặm của backend ghi thành km, tròn số. */
      km: (miles: number) => number(Math.round(milesToKm(miles))),
      money,
      /** Ngày đầu đến ngày cuối; chưa đọc được kỳ thì ghi mã kỳ. */
      period: ({ payPeriodCode, payPeriodId }: Pick<DriverSettlementView, "payPeriodCode" | "payPeriodId">) => {
        const period = byId.get(payPeriodId);
        return period ? periodText(period) : (payPeriodCode ?? "—");
      },
      percent: (share: number) => share.toLocaleString(locale, { maximumFractionDigits: 0, style: "percent" }),
      periodText,
      ratePerKm: (perMile: number, currency: string) => {
        const digits = perKmFractionDigits(currency);
        return formatMoney(perMileToPerKm(perMile, digits), { currency, locale, maximumFractionDigits: digits });
      },
    };
  }, [date, i18n.language, instantDay, number, payPeriods, t]);
};
