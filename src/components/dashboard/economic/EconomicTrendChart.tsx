import React, { useState } from "react";
import { Segmented } from "antd";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EconomicBlockNotice } from "@/components/dashboard/economic/EconomicBlockNotice";
import type { EconomicBlockState } from "@/hooks/dashboard/useEconomicOverview";
import type { EconomicPeriodRow, EconomicSummary } from "@/utils/dashboard/economicOverview";
import { formatVndAxis, formatVndShort } from "@/utils/dashboard/vndFormat";

export type ChartViewType = "revenue_growth" | "otd_sla" | "combined";

interface EconomicTrendChartProps {
  series: EconomicPeriodRow[];
  summary: EconomicSummary;
  financial: EconomicBlockState;
  otd: EconomicBlockState;
}

const CHART_TITLES: Record<ChartViewType, string> = {
  revenue_growth: "Doanh thu, Chi phí & Lợi nhuận theo tháng",
  otd_sla: "Tỷ lệ giao hàng đúng hạn (OTD) theo tháng",
  combined: "Phân tích Doanh thu & Chi phí vận hành",
};

const CHART_MARGIN = { top: 12, right: 24, bottom: 4, left: 10 };
const TOOLTIP_STYLE = {
  backgroundColor: "#0f172a",
  border: "none",
  borderRadius: "10px",
  color: "#fff",
  fontSize: "12.5px",
};
const LEGEND_STYLE = { fontSize: "12.5px", paddingTop: "10px" };

const toNumber = (value: unknown) => (typeof value === "number" ? value : Number(value) || 0);
const moneyTooltip = (value: unknown, name: unknown) => [formatVndShort(toNumber(value)), String(name || "")];
const percentTooltip = (value: unknown, name: unknown) => [`${toNumber(value)}%`, String(name || "")];

const showPercent = (value: number | null) => (value === null ? "—" : `${value}%`);

export const EconomicTrendChart: React.FC<EconomicTrendChartProps> = ({ series, summary, financial, otd }) => {
  const [chartView, setChartView] = useState<ChartViewType>("revenue_growth");
  const hasRevenue = series.some((row) => row.revenue > 0 || row.operatingCost !== null);
  const hasOtd = series.some((row) => row.otdPercent !== null);

  const financialChart = (withBars: boolean) => (
    <ComposedChart data={series} margin={CHART_MARGIN}>
      <defs>
        <linearGradient id="growthAreaGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#1677e8" stopOpacity={0.28} />
          <stop offset="95%" stopColor="#1677e8" stopOpacity={0.01} />
        </linearGradient>
      </defs>
      <CartesianGrid stroke="#f1f5f9" vertical={false} />
      <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} />
      <YAxis stroke="#94a3b8" tickFormatter={formatVndAxis} tick={{ fontSize: 12 }} tickLine={false} width={62} />
      <Tooltip formatter={moneyTooltip} contentStyle={TOOLTIP_STYLE} />
      <Legend wrapperStyle={LEGEND_STYLE} />
      {withBars ? (
        <Bar dataKey="operatingCost" name="Chi phí vận hành" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={36} />
      ) : (
        <Area
          type="monotone"
          dataKey="revenue"
          name="Doanh thu"
          stroke="#1677e8"
          strokeWidth={3}
          fill="url(#growthAreaGradient)"
          dot={{ fill: "#1677e8", r: 4, strokeWidth: 1, stroke: "#fff" }}
        />
      )}
      {withBars ? (
        <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#1677e8" strokeWidth={3} dot={{ r: 4 }} />
      ) : (
        <Line
          type="monotone"
          dataKey="operatingCost"
          name="Chi phí vận hành"
          stroke="#f59e0b"
          strokeWidth={2.2}
          strokeDasharray="4 3"
          dot={{ fill: "#f59e0b", r: 3 }}
        />
      )}
      <Line type="monotone" dataKey="netProfit" name="Lợi nhuận ròng" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
    </ComposedChart>
  );

  const otdChart = (
    <ComposedChart data={series} margin={CHART_MARGIN}>
      <CartesianGrid stroke="#f1f5f9" vertical={false} />
      <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 12 }} tickLine={false} />
      <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12 }} tickLine={false} width={50} />
      <Tooltip formatter={percentTooltip} contentStyle={TOOLTIP_STYLE} />
      <Legend wrapperStyle={LEGEND_STYLE} />
      <ReferenceLine y={96} label="Mục tiêu SLA (96%)" stroke="#ef4444" strokeDasharray="4 4" />
      <Line
        type="monotone"
        dataKey="otdPercent"
        name="Tỷ lệ giao đúng hạn (OTD %)"
        stroke="#0ea5e9"
        strokeWidth={3.5}
        dot={{ fill: "#0ea5e9", r: 5, strokeWidth: 2, stroke: "#fff" }}
      />
    </ComposedChart>
  );

  const isOtdView = chartView === "otd_sla";

  return (
    <div className="ops-chart-card">
      <div className="ops-chart-card__header">
        <div>
          <h3>{CHART_TITLES[chartView]}</h3>
        </div>
        <Segmented<ChartViewType>
          options={[
            { label: "Doanh thu & Lợi nhuận", value: "revenue_growth" },
            { label: "Đúng hạn (OTD)", value: "otd_sla" },
            { label: "Cột & Đường", value: "combined" },
          ]}
          value={chartView}
          onChange={(val) => setChartView(val)}
        />
      </div>

      <div className="ops-chart-card__sub-metrics">
        <div className="ops-sub-metric-item">
          <span className="ops-sub-metric-item__label">Tăng trưởng doanh thu (MoM)</span>
          <div className="ops-sub-metric-item__val">{showPercent(summary.growthRate)}</div>
        </div>
        <div className="ops-sub-metric-item">
          <span className="ops-sub-metric-item__label">Biên Lợi nhuận ròng</span>
          <div className="ops-sub-metric-item__val">{showPercent(summary.marginPercent)}</div>
        </div>
        <div className="ops-sub-metric-item">
          <span className="ops-sub-metric-item__label">Hiệu suất Đúng hẹn</span>
          <div className="ops-sub-metric-item__val">{showPercent(summary.otdPercent)}</div>
        </div>
      </div>

      <div className="ops-chart-card__content">
        <EconomicBlockNotice
          state={isOtdView ? otd : financial}
          isEmpty={isOtdView ? !hasOtd : !hasRevenue}
          emptyText={
            isOtdView
              ? "Chưa có lô hàng đến hạn giao trong 6 tháng gần nhất."
              : "Chưa có doanh thu hoặc chi phí được ghi nhận trong 6 tháng gần nhất."
          }
        >
          <ResponsiveContainer width="100%" height={310}>
            {isOtdView ? otdChart : financialChart(chartView === "combined")}
          </ResponsiveContainer>
        </EconomicBlockNotice>
      </div>
    </div>
  );
};
