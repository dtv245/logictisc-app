/** Sáu ô số của tab kinh doanh, so với cùng những ngày đó của tháng trước. */
import {
  ClockCircleOutlined,
  DollarOutlined,
  FileTextOutlined,
  PercentageOutlined,
  RiseOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { KpiCards, type Kpi } from "@/components/dashboard/KpiCards";
import { routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { BusinessReports } from "@/hooks/dashboard/useBusinessReports";
import type { CardState } from "@/types/dashboard/overview.types";
import { grossProfit, metricValue, onTimePercent, percentChange } from "@/utils/dashboard/reports";
import { milesToKm } from "@/utils/loads/loadUnits";

const both = (left: CardState, right: CardState): CardState => ({
  error: left.error ?? right.error,
  isLoading: left.isLoading || right.isLoading,
  refetch: () => {
    left.refetch();
    right.refetch();
  },
});

export const BusinessKpis = ({ previousMonth, reports }: { previousMonth: number; reports: BusinessReports }) => {
  const { t } = useTranslation();
  const { millions, number } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.business.${key}`, values);
  const { aging, costs, costsBefore, customers, customersBefore, executive, executiveBefore, onTime, onTimeBefore } = reports;

  const revenue = metricValue(customers.data?.totalRevenue);
  const cost = metricValue(costs.data?.totalCost);
  const profit = grossProfit(revenue, cost);
  const onTimeNow = onTimePercent(onTime.data);
  const onTimeThen = onTimePercent(onTimeBefore.data);
  const loaded = metricValue(executive.data?.loadedMilesPct);
  const loadedBefore = metricValue(executiveBefore.data?.loadedMilesPct);
  const loadedMiles = executive.data?.loadedMilesPct?.denominator;
  const overdue = metricValue(aging.data?.overdueTotal);
  const outstanding = metricValue(aging.data?.outstandingTotal);

  /** Phần trăm tăng giảm; đứng yên hoặc không có số tháng trước thì không vẽ mũi tên. */
  const change = (delta: number | null, isUpGood: boolean, format: (value: number) => string): Kpi["change"] =>
    delta ? { isGood: delta > 0 === isUpGood, isUp: delta > 0, text: format(Math.abs(delta)) } : undefined;
  const percent = (value: number) => `${number(value, 1)}%`;
  const points = (value: number) => text("points", { value: number(value, 1) });
  const difference = (value: number | null, before: number | null) =>
    value === null || before === null ? null : Math.round((value - before) * 10) / 10;

  const revenueDelta = percentChange(revenue, metricValue(customersBefore.data?.totalRevenue));
  const costDelta = percentChange(cost, metricValue(costsBefore.data?.totalCost));
  const onTimeDelta = difference(onTimeNow, onTimeThen);
  const loadedDelta = difference(loaded, loadedBefore);
  const compared = (delta: number | null, key: "samePeriod" | "vsMonth") =>
    delta === null ? text("noCompare", { month: previousMonth }) : text(key, { month: previousMonth });

  const items: Kpi[] = [
    {
      change: change(revenueDelta, true, percent),
      icon: <DollarOutlined />,
      key: "revenue",
      label: text("revenue"),
      state: customers,
      sub: compared(revenueDelta, "samePeriod"),
      to: routes.profitability,
      tone: "processing",
      unit: text("million"),
      value: revenue === null ? null : millions(revenue),
    },
    {
      change: change(costDelta, false, percent),
      icon: <WalletOutlined />,
      key: "cost",
      label: text("cost"),
      state: costs,
      sub: compared(costDelta, "samePeriod"),
      to: routes.profitability,
      tone: "urgent",
      unit: text("million"),
      value: cost === null ? null : millions(cost),
    },
    {
      icon: <RiseOutlined />,
      isAlarming: profit !== null && profit.amount < 0,
      key: "profit",
      label: text("profit"),
      state: both(customers, costs),
      sub: profit ? text("profitSub", { percent: number(profit.percent, 1) }) : text("profitUnknown"),
      to: routes.profitability,
      tone: profit !== null && profit.amount < 0 ? "error" : "success",
      unit: text("million"),
      value: profit ? millions(profit.amount) : null,
    },
    {
      change: change(onTimeDelta, true, points),
      icon: <ClockCircleOutlined />,
      key: "onTime",
      label: text("onTime"),
      state: onTime,
      sub: onTimeNow === null ? text("onTimeNone") : compared(onTimeDelta, "vsMonth"),
      tone: "moving",
      unit: "%",
      value: onTimeNow === null ? null : number(onTimeNow, 1),
    },
    {
      change: change(loadedDelta, true, points),
      icon: <PercentageOutlined />,
      key: "loaded",
      label: text("loaded"),
      state: executive,
      sub: loaded === null || !loadedMiles ? text("loadedNone") : text("loadedSub", { km: number(milesToKm(loadedMiles)) }),
      tone: "suggestion",
      unit: "%",
      value: loaded === null ? null : number(loaded, 1),
    },
    {
      icon: <FileTextOutlined />,
      isAlarming: Boolean(overdue),
      key: "overdue",
      label: text("overdue"),
      state: aging,
      sub: outstanding === null ? "" : text("overdueSub", { total: millions(outstanding) }),
      to: routes.resources.invoices.list,
      tone: overdue ? "error" : "neutral",
      unit: text("million"),
      value: overdue === null ? null : millions(overdue),
    },
  ];

  return <KpiCards items={items} />;
};
