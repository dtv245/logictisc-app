/** Tuyến nào lãi nhất, tài xế nào làm tốt nhất. */
import { Alert, Progress, Table, theme, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import type { BusinessReports } from "@/hooks/dashboard/useBusinessReports";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type { CardState } from "@/types/dashboard/overview.types";
import type { DriverRankingItem } from "@/types/dashboard/executiveReport.types";
import { driverKm, type LaneRow } from "@/utils/dashboard/reports";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { statusColors } from "@/utils/status/statusPalette";

/** Biên lãi dưới mức này tô đỏ. */
const THIN_MARGIN = 15;
const GOOD_ON_TIME = 90;

export const LanesCard = ({ lanes, state }: { lanes: readonly LaneRow[]; state: CardState }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { millions, number } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.business.${key}`, values);

  const columns: ColumnsType<LaneRow> = [
    {
      key: "lane",
      render: (_, { destination, km, origin }) => (
        <TwoLineCell
          main={t("overview.trips.routeValue", { from: origin ?? text("unknownPlace"), to: destination ?? text("unknownPlace") })}
          sub={km ? `${number(km)} km` : null}
        />
      ),
      title: text("lane"),
    },
    { align: "right", dataIndex: "loadCount", render: (value: number) => number(value), title: text("orders") },
    { align: "right", dataIndex: "revenue", render: (value: number) => millions(value), title: text("revenue") },
    {
      align: "right",
      dataIndex: "profit",
      render: (value: number | null) => (value === null ? EMPTY_VALUE_PLACEHOLDER : millions(value)),
      title: text("profitColumn"),
    },
    {
      dataIndex: "margin",
      render: (value: number | null) =>
        value === null ? <Typography.Text type="secondary">{text("noCost")}</Typography.Text> : (
          <Progress
            aria-label={text("margin")}
            format={() => `${number(value)}%`}
            percent={Math.max(0, value)}
            size="small"
            strokeColor={value < THIN_MARGIN ? statusColors("error", token).text : undefined}
          />
        ),
      title: text("margin"),
      width: 136,
    },
  ];

  return (
    <OverviewCard
      empty={text("lanesEmpty")}
      extra={
        <>
          <Typography.Text type="secondary">{text("lanesNote")}</Typography.Text>
          <Link to={routes.profitability}>{text("profitLink")}</Link>
        </>
      }
      isEmpty={lanes.length === 0}
      isFlush
      size="half"
      state={state}
      title={text("lanesTitle")}
    >
      <Table<LaneRow> columns={columns} dataSource={[...lanes]} pagination={false} rowKey="key" scroll={{ x: 520 }} size="middle" />
    </OverviewCard>
  );
};

interface DriverRankingCardProps {
  month: number;
  ranking: BusinessReports["drivers"];
}

export const DriverRankingCard = ({ month, ranking }: DriverRankingCardProps) => {
  const { t } = useTranslation();
  const { millions, number } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.business.${key}`, values);
  const drivers = (ranking.data?.drivers ?? []).filter(({ completedLoads }) => completedLoads > 0);

  const columns: ColumnsType<DriverRankingItem> = [
    {
      key: "name",
      render: (_, { driverId, driverName, rank }) => (
        <>
          <Typography.Text type="secondary">{rank}</Typography.Text>{" "}
          <Link to={recordPath(routes.resources.drivers.show, driverId)}>{driverName}</Link>
        </>
      ),
      title: t("overview.drivers.name"),
    },
    { align: "right", dataIndex: "score", render: (value: number) => number(value), title: text("score") },
    { align: "right", dataIndex: "completedLoads", render: (value: number) => number(value), title: text("orders") },
    { align: "right", key: "km", render: (_, driver) => number(driverKm(driver)), title: t("overview.trips.km") },
    {
      align: "right",
      dataIndex: "onTimePercent",
      render: (value: number) => (
        <StatusTag label={`${number(value)}%`} tone={value < GOOD_ON_TIME ? "warning" : "success"} />
      ),
      title: text("onTime"),
    },
    { align: "right", dataIndex: "revenue", render: (value: number) => millions(value), title: text("revenue") },
  ];

  return (
    <OverviewCard
      empty={text("driversEmpty")}
      extra={<Typography.Text type="secondary">{text("driversNote")}</Typography.Text>}
      isEmpty={drivers.length === 0}
      isFlush
      size="half"
      state={ranking}
      title={text("driversTitle", { month })}
    >
      {ranking.data?.isMock ? <Alert banner message={text("driversSample")} type="warning" /> : null}
      <Table<DriverRankingItem>
        columns={columns}
        dataSource={drivers}
        pagination={false}
        rowKey="driverId"
        scroll={{ x: 520 }}
        size="middle"
      />
    </OverviewCard>
  );
};
