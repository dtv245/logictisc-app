/** Financial display formatting only; missing values are never replaced by zero, per-mile rates are shown per km. */
import { formatMoney, toMoneyDecimal } from "@/utils/formatters/money";
import { KM_PER_MILE } from "@/utils/loads/loadUnits";
import type { FinancialDecimal, ProfitabilityMetricDto } from "@/types/profitability/profitability.dto";

export function financialAmount(value: FinancialDecimal | null | undefined, currency: string | null | undefined, locale: string): string {
  if (value == null || !currency) return "—";
  try { return formatMoney(value, { currency, locale, currencyDisplay: "code" }); }
  catch { return "—"; }
}

export function financialMetricValue(metric: ProfitabilityMetricDto | null | undefined, currency: string, locale: string): string {
  if (!metric || !["AVAILABLE", "PARTIAL"].includes(metric.availability) || metric.value == null) return "—";
  try {
    if (metric.unit === "PERCENT") return `${toMoneyDecimal(metric.value).toString()}%`;
    // Scaling an explicit ratio to percent is display formatting only.
    if (metric.unit === "RATIO") return `${toMoneyDecimal(metric.value).times(100).toString()}%`;
    if (metric.unit === "CURRENCY_PER_MILE") {
      return formatMoney(toMoneyDecimal(metric.value).dividedBy(KM_PER_MILE).toString(), {
        currency, locale, currencyDisplay: "code", minimumFractionDigits: 0, maximumFractionDigits: 4,
      });
    }
    return formatMoney(metric.value, { currency, locale, currencyDisplay: "code" });
  } catch { return "—"; }
}
