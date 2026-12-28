/** Số lượng và đơn giá của một dòng quyết toán, viết theo đơn vị người dùng thấy. */
import type { TFunction } from "i18next";

import type { SettlementLineView } from "@/types/settlements/settlement.dto";
import { formatPercentDisplay, formatRate, perKmFractionDigits } from "@/utils/drivers/driverPayPolicy";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { formatMoney } from "@/utils/formatters/money";
import { milesToKm } from "@/utils/loads/loadUnits";
import { perMileToPerKm } from "@/utils/formatters/payRateUnits";

const isMissing = (value: number | string | null | undefined): boolean =>
  value === null || value === undefined || value === "";

/**
 * Dòng lương quãng đường: backend ghi dặm và tiền trên một dặm, ở đây đổi sang km. Dòng lương
 * theo doanh thu có "số lượng" là số tiền và "đơn giá" là tỷ lệ.
 */
export const settlementLineDisplay = (
  { currency, lineType, quantity, rate, unit }: SettlementLineView,
  t: TFunction,
  locale: string,
): { quantity: string; rate: string } => {
  const display = { quantity: EMPTY_VALUE_PLACEHOLDER, rate: EMPTY_VALUE_PLACEHOLDER };
  if (lineType === "REVENUE_PERCENT") {
    if (!isMissing(quantity)) {
      display.quantity = formatMoney(quantity, { currency, currencyDisplay: "code", locale });
    }
    if (!isMissing(rate)) display.rate = formatPercentDisplay(Number(rate), locale);
    return display;
  }

  const isPerDistance = unit === "MILE";
  const unitLabel = t(`settlements.units.${unit}`, { defaultValue: unit });
  if (!isMissing(quantity)) {
    const count = isPerDistance ? milesToKm(Number(quantity)) : Number(quantity);
    display.quantity = `${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(count)} ${unitLabel}`;
  }
  if (!isMissing(rate)) {
    display.rate = formatRate(isPerDistance ? perMileToPerKm(rate, perKmFractionDigits(currency)) : rate, {
      currency,
      fractionDigits: isPerDistance ? perKmFractionDigits(currency) : undefined,
      locale,
      unit: unitLabel,
    });
  }
  return display;
};
