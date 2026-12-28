/** Bốn ô số đầu màn Lợi nhuận, cộng từ báo cáo theo tuyến vì báo cáo này gồm mọi đơn. */
import { useTranslation } from "react-i18next";

import { StatCards, type Stat } from "@/components/ui/StatCards";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { ProfitReport } from "@/hooks/profitability/useProfitReports";
import { REPORT_CURRENCY } from "@/utils/dashboard/reports";
import { profitTotals, type LaneProfitRow } from "@/utils/profitability/profitRows";

export const ProfitStats = ({ lanes }: { lanes: ProfitReport<LaneProfitRow> }) => {
  const { t } = useTranslation();
  const { money, number } = useLoadFormat();
  const totals = lanes.rows && profitTotals(lanes.rows);
  const text = (key: string, values?: Record<string, unknown>) => t(`profit.stats.${key}`, values);
  const amount = (value: number | null | undefined) => (value == null ? null : money(value, REPORT_CURRENCY));

  const stats: Stat[] = [
    { key: "revenue", label: text("revenue"), sub: text("revenueSub"), value: amount(totals?.revenue) },
    {
      key: "cost",
      label: text("cost"),
      sub: totals?.tripCosts ? text("tripCosts", { amount: amount(totals.tripCosts) }) : text("costSub"),
      value: amount(totals?.cost),
    },
    {
      key: "profit",
      label: text("profit"),
      sub: text(totals?.isProvisional ? "provisional" : "profitSub"),
      tone: totals?.profit == null ? undefined : totals.profit < 0 ? "error" : "success",
      value: amount(totals?.profit),
    },
    {
      key: "losing",
      label: text("losing"),
      tone: totals?.losing ? "error" : undefined,
      value: totals?.rows ? text("losingValue", { count: totals.losing, total: number(totals.rows) }) : null,
    },
  ];
  return (
    <StatCards
      items={stats.map((stat) => ({
        ...stat,
        hasError: Boolean(lanes.error),
        isLoading: lanes.isLoading,
        onRetry: lanes.refetch,
      }))}
    />
  );
};
