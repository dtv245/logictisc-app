/** Hai biểu đồ sáu tháng: doanh thu với chi phí, và tỷ lệ giao đúng hẹn. */
import { Descriptions, Segmented, Table, theme, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import type { BusinessReports } from "@/hooks/dashboard/useBusinessReports";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { CardState } from "@/types/dashboard/overview.types";
import { grossProfit, type TrendPoint } from "@/utils/dashboard/reports";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { chartColors } from "@/utils/status/statusPalette";

const MILLION = 1_000_000;
const TREND_HEIGHT = 268;
const ON_TIME_HEIGHT = 176;

const useChartStyle = () => {
  const { token } = theme.useToken();
  const tick = { fill: token.colorTextSecondary, fontSize: 12 };
  return {
    axis: { axisLine: false, tick, tickLine: false },
    colors: chartColors(token),
    cursor: { fill: token.colorFillTertiary },
    cursorLine: { stroke: token.colorBorder },
    grid: token.colorBorderSecondary,
    label: { fill: token.colorText, fontSize: 12 },
    surface: token.colorBgContainer,
    tooltip: {
      contentStyle: {
        background: token.colorBgElevated,
        border: "none",
        borderRadius: token.borderRadius,
        boxShadow: token.boxShadowSecondary,
      },
      itemStyle: { color: token.colorText },
      labelStyle: { color: token.colorText, fontWeight: 600 },
    },
  };
};

interface RevenueCardProps {
  now: number;
  points: readonly TrendPoint[];
  state: CardState;
}

/** Dòng đầu của thẻ khi rê chuột: "Tháng 8/2026", trục chỉ ghi "T8". */
const fullMonth = (_: unknown, payload: ReadonlyArray<{ payload?: { month?: string } }>) => payload[0]?.payload?.month;

const inMillions = (amount: number | null) => (amount === null ? null : Math.round((amount / MILLION) * 100) / 100);

export const RevenueCard = ({ now, points, state }: RevenueCardProps) => {
  const { t } = useTranslation();
  const { date, millions, number } = useOverviewFormat();
  const { axis, colors, cursor, grid, label, tooltip } = useChartStyle();
  const [view, setView] = useState<"chart" | "table">("chart");
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.business.${key}`, values);
  const today = dayjs(now);

  const data = points.map(({ cost, key, month, revenue }) => ({
    cost: inMillions(cost),
    month: text("monthYear", { month, year: key.slice(0, 4) }),
    name: text("monthShort", { month }),
    revenue: inMillions(revenue),
  }));
  const money = (value: number | null) => (value === null ? EMPTY_VALUE_PLACEHOLDER : millions(value));
  const columns: ColumnsType<TrendPoint> = [
    { key: "month", render: (_, { month }) => text("month", { month }), title: text("monthColumn") },
    { align: "right", dataIndex: "revenue", render: money, title: text("revenue") },
    { align: "right", dataIndex: "cost", render: money, title: text("cost") },
    {
      align: "right",
      key: "profit",
      render: (_, { cost, revenue }) => money(grossProfit(revenue, cost)?.amount ?? null),
      title: text("profit"),
    },
  ];

  return (
    <OverviewCard
      empty={text("trendEmpty")}
      extra={
        <>
          <ul className="overview-legend">
            <li><span aria-hidden="true" style={{ background: colors[0] }} />{text("revenue")}</li>
            <li><span aria-hidden="true" style={{ background: colors[1] }} />{text("cost")}</li>
          </ul>
          <Segmented
            aria-label={text("view")}
            name="overview-trend-view"
            onChange={setView}
            options={[{ label: text("chart"), value: "chart" as const }, { label: text("table"), value: "table" as const }]}
            size="small"
            value={view}
          />
        </>
      }
      isEmpty={points.every(({ cost, revenue }) => !cost && !revenue)}
      size="two-thirds"
      state={state}
      title={text("trendTitle")}
    >
      {view === "table" ? (
        <Table<TrendPoint> columns={columns} dataSource={[...points]} pagination={false} rowKey="key" size="small" />
      ) : (
        <ResponsiveContainer height={TREND_HEIGHT} width="100%">
          <BarChart accessibilityLayer barGap={2} data={data} margin={{ bottom: 0, left: -16, right: 8, top: 20 }}>
            <CartesianGrid stroke={grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="name" {...axis} />
            <YAxis tickFormatter={(value: number) => number(value)} {...axis} />
            <Tooltip
              cursor={cursor}
              formatter={(value) => text("millionValue", { value: number(Number(value), 2) })}
              labelFormatter={fullMonth}
              {...tooltip}
            />
            <Bar dataKey="revenue" fill={colors[0]} isAnimationActive={false} maxBarSize={24} name={text("revenue")} radius={[4, 4, 0, 0]}>
              <LabelList dataKey="revenue" formatter={(value) => number(Number(value), 1)} position="top" {...label} />
            </Bar>
            <Bar dataKey="cost" fill={colors[1]} isAnimationActive={false} maxBarSize={24} name={text("cost")} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
      <Typography.Text type="secondary">
        {text("trendNote", { date: date(today.format("YYYY-MM-DD")), month: today.month() + 1 })}
      </Typography.Text>
    </OverviewCard>
  );
};

interface OnTimeCardProps {
  points: readonly TrendPoint[];
  reports: Pick<BusinessReports, "delays" | "onTime" | "transit">;
  state: CardState;
}

export const OnTimeCard = ({ points, reports, state }: OnTimeCardProps) => {
  const { t } = useTranslation();
  const { duration, number } = useOverviewFormat();
  const { axis, colors, cursorLine, grid, label, surface, tooltip } = useChartStyle();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.business.${key}`, values);
  const report = reports.onTime.data;
  const delays = reports.delays.data;

  const data = points.map(({ key, month, onTime }) => ({
    month: text("monthYear", { month, year: key.slice(0, 4) }),
    name: text("monthShort", { month }),
    onTime,
  }));
  const known = data.flatMap(({ onTime }) => (onTime === null ? [] : [onTime]));
  // Trục bắt đầu ở bội số 10 ngay dưới tháng thấp nhất để thấy được thay đổi.
  const low = Math.max(0, Math.floor((Math.min(...known) - 1) / 10) * 10);
  const lastKnown = data.reduce((last, { onTime }, index) => (onTime === null ? last : index), -1);

  const minutes = (value?: number) => (value ? duration(value) : null);
  const facts = [
    { label: text("delayAverage"), value: delays?.totalLateLoads ? minutes(delays.averageDelayMinutes) : null },
    { label: text("delayMax"), value: delays?.totalLateLoads ? minutes(delays.maxDelayMinutes) : null },
    { label: text("transit"), value: minutes(reports.transit.data?.averageTransitMinutes) },
  ].filter(({ value }) => value !== null);

  return (
    <OverviewCard
      empty={text("onTimeEmpty")}
      extra={report?.totalEligibleLoads ? (
        <Typography.Text type="secondary">
          {text("onTimeOf", { onTime: report.onTimeLoads ?? 0, total: report.totalEligibleLoads })}
        </Typography.Text>
      ) : null}
      isEmpty={known.length === 0}
      state={state}
      title={text("onTimeTitle")}
    >
      <ResponsiveContainer height={ON_TIME_HEIGHT} width="100%">
        <LineChart accessibilityLayer data={data} margin={{ bottom: 0, left: -20, right: 24, top: 20 }}>
          <CartesianGrid stroke={grid} strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="name" {...axis} />
          <YAxis domain={[low, 100]} tickCount={3} {...axis} />
          <Tooltip
            cursor={cursorLine}
            formatter={(value) => `${number(Number(value), 1)}%`}
            labelFormatter={fullMonth}
            {...tooltip}
          />
          <Line
            connectNulls={false}
            dataKey="onTime"
            dot={({ cx, cy, index, value }) => (
              <g key={index}>
                {value === null || cy == null ? null : (
                  <circle cx={cx} cy={cy} fill={colors[0]} r={index === lastKnown ? 5 : 2} stroke={surface} strokeWidth={2} />
                )}
                {index === lastKnown && cy != null ? (
                  <text textAnchor="middle" x={cx} y={Number(cy) - 12} {...label} fontWeight={600}>{number(Number(value), 1)}</text>
                ) : null}
              </g>
            )}
            isAnimationActive={false}
            name={text("onTime")}
            stroke={colors[0]}
            strokeWidth={2}
            type="linear"
          />
        </LineChart>
      </ResponsiveContainer>
      {facts.length > 0 ? (
        <Descriptions
          column={1}
          items={facts.map(({ label: name, value }) => ({ children: value, key: name, label: name }))}
          size="small"
        />
      ) : null}
    </OverviewCard>
  );
};
