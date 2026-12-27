/** Các chuyến được tính công trong kỳ: km kế hoạch, km thực tế, tiền công và phụ phí của từng chuyến. */
import { Alert, Button, Card, Table, Typography, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { EmptyState } from "@/components/ui/EmptyState";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import { useSettlementTripNames } from "@/hooks/settlements/useSettlementTripNames";
import type { SettlementTrip, SettlementTripsResult } from "@/hooks/settlements/useSettlementTrips";
import { sharedMileRate, sumAmounts } from "@/utils/settlements/settlementRows";

interface SettlementTripsCardProps {
  currency: string;
  records: SettlementTripsResult;
}

type Miles = number | null | undefined;

const isKnown = (value: Miles): value is number => value !== null && value !== undefined;

/** Tổng số dặm; thiếu một chuyến thì chưa cộng được. */
const totalMiles = (values: readonly Miles[]): number | null =>
  values.length > 0 && values.every(isKnown) ? sumAmounts(values.filter(isKnown)) : null;

export const SettlementTripsCard = ({ currency, records }: SettlementTripsCardProps) => {
  const { t } = useTranslation();
  const { day, km, money, ratePerKm } = useSettlementText();
  const nameOf = useSettlementTripNames();
  const { canSeeTrips, isError, isLoading, retry, trips } = records;
  const text = (key: string, values?: Record<string, unknown>) => t(`driverSettlements.trips.${key}`, values);
  const rate = sharedMileRate(trips);
  const milesText = (value: Miles) => (isKnown(value) ? km(value) : "—");
  // Số km tính tiền chỉ đáng một cột riêng khi nó không trùng số km thực tế đang hiện.
  const hasPaidColumn = trips.some(({ actualMiles, paidMiles }) => paidMiles !== null && (!canSeeTrips || milesText(paidMiles) !== milesText(actualMiles)));
  const hasExtraColumn = trips.some(({ extraPay }) => extraPay !== 0);

  const numeric = (key: string, read: (trip: SettlementTrip) => React.ReactNode, total: React.ReactNode) => ({ key, read, total });
  const figures = [
    ...(canSeeTrips
      ? [
          numeric("planned", ({ plannedMiles }) => milesText(plannedMiles), milesText(totalMiles(trips.map(({ plannedMiles }) => plannedMiles)))),
          numeric(
            "actual",
            ({ actualMiles, gap }) => (gap ? <Typography.Text strong type="danger">{milesText(actualMiles)}</Typography.Text> : milesText(actualMiles)),
            milesText(totalMiles(trips.map(({ actualMiles }) => actualMiles))),
          ),
        ]
      : []),
    ...(hasPaidColumn
      ? [numeric("paid", ({ paidMiles }) => milesText(paidMiles), milesText(totalMiles(trips.map(({ paidMiles }) => paidMiles))))]
      : []),
    numeric("pay", ({ pay }) => money(pay, currency), money(sumAmounts(trips.map(({ pay }) => pay)), currency)),
    ...(hasExtraColumn
      ? [numeric("extra", ({ extraPay }) => money(extraPay, currency), money(sumAmounts(trips.map(({ extraPay }) => extraPay)), currency))]
      : []),
    numeric("total", ({ total }) => money(total, currency), money(sumAmounts(trips.map(({ total }) => total)), currency)),
  ];

  const columns: TableColumnsType<SettlementTrip> = [
    {
      key: "trip",
      render: (_, trip, index) => {
        const { name, path, route } = nameOf(trip, index);
        return <TwoLineCell main={path ? <Link to={path}>{name}</Link> : name} sub={route} />;
      },
      title: text("columns.trip"),
    },
    ...(canSeeTrips
      ? [{ key: "day", render: (_: unknown, { trip }: SettlementTrip) => day(trip?.completedAt), title: text("columns.day") }]
      : []),
    ...figures.map(({ key, read }) => ({
      align: "right" as const,
      className: "tabular-nums",
      key,
      render: (_: unknown, trip: SettlementTrip) => read(trip),
      title: text(`columns.${key}`),
    })),
  ];
  const labelSpan = canSeeTrips ? 2 : 1;

  return (
    <Card
      className="table-card"
      extra={rate === null ? null : <Typography.Text type="secondary">{text("rate", { rate: ratePerKm(rate, currency) })}</Typography.Text>}
      title={text("title")}
    >
      {isError ? (
        <Alert
          action={<Button onClick={retry} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          message={text("failed")}
          showIcon
          type="warning"
        />
      ) : null}
      <Table<SettlementTrip>
        columns={columns}
        dataSource={trips}
        loading={isLoading}
        locale={{ emptyText: <EmptyState title={text("empty")} /> }}
        pagination={false}
        rowKey="tripId"
        scroll={{ x: "max-content" }}
        size="middle"
        summary={trips.length === 0 ? undefined : () => (
          <Table.Summary.Row>
            <Table.Summary.Cell colSpan={labelSpan} index={0}><strong>{text("total", { count: trips.length })}</strong></Table.Summary.Cell>
            {figures.map(({ key, total }, index) => (
              <Table.Summary.Cell align="right" className="tabular-nums" index={labelSpan + index} key={key}><strong>{total}</strong></Table.Summary.Cell>
            ))}
          </Table.Summary.Row>
        )}
      />
      {canSeeTrips || isLoading || trips.length === 0 ? null : (
        <Typography.Paragraph className="table-card__note" type="secondary">{text("hidden")}</Typography.Paragraph>
      )}
    </Card>
  );
};
