/** Bảng lãi lỗ dùng chung cho ba cách nhóm: theo đơn, theo xe và theo tuyến. */
import { Progress, Table, theme, Typography, type TableProps } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { BaseTable } from "@/components/ui/BaseTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { ProfitReport } from "@/hooks/profitability/useProfitReports";
import { useProfitText } from "@/hooks/profitability/useProfitText";
import { COST_KINDS, profitTotals, type ProfitFigures, type ProfitRow } from "@/utils/profitability/profitRows";
import { statusColors } from "@/utils/status/statusPalette";

const MarginCell = ({ margin }: { margin: number | null }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  if (margin === null) return <>—</>;
  const color = statusColors(margin < 0 ? "error" : "success", token).text;
  return (
    <Progress
      aria-label={t("profit.columns.margin")}
      format={() => <span style={margin < 0 ? { color } : undefined}>{margin}%</span>}
      percent={Math.min(100, Math.max(2, margin))}
      size="small"
      strokeColor={color}
    />
  );
};

const ProfitCell = ({ row }: { row: ProfitFigures }) => {
  const { amount } = useLoadFormat();
  const { note } = useProfitText();
  const { currency, profit } = row;
  return (
    <TwoLineCell
      main={profit === null ? "—" : (
        <Typography.Text strong style={{ fontSize: "inherit" }} type={profit < 0 ? "danger" : undefined}>
          {amount(profit, currency)}
        </Typography.Text>
      )}
      sub={note(row)}
    />
  );
};

interface ProfitTableProps<T extends ProfitRow> {
  emptyText: string;
  nameOf: (row: T) => ReactNode;
  nameTitle: string;
  onRowClick?: (row: T) => void;
  pagination?: TableProps<T>["pagination"];
  report: ProfitReport<T>;
  /** Tên dòng cộng, theo số dòng được cộng. */
  totalLabel: (count: number) => string;
}

export const ProfitTable = <T extends ProfitRow>({
  emptyText, nameOf, nameTitle, onRowClick, pagination = false, report, totalLabel,
}: ProfitTableProps<T>) => {
  const { t } = useTranslation();
  const { amount } = useLoadFormat();
  const rows = report.rows ?? [];
  const totals = profitTotals(rows);

  const moneyColumn = (key: string, title: string, read: (row: T) => number): ColumnsType<T>[number] => ({
    align: "right",
    className: "tabular-nums",
    key,
    render: (_, row) => amount(read(row), row.currency),
    title,
  });

  const columns: ColumnsType<T> = [
    { key: "name", render: (_, row) => nameOf(row), title: nameTitle, width: 240 },
    moneyColumn("revenue", t("profit.columns.revenue"), ({ revenue }) => revenue),
    ...COST_KINDS.map((kind) => moneyColumn(kind, t(`profit.costs.${kind}`), ({ costs }) => costs[kind])),
    { key: "margin", render: (_, { margin }) => <MarginCell margin={margin} />, title: t("profit.columns.margin"), width: 150 },
    {
      align: "right",
      className: "tabular-nums",
      key: "profit",
      render: (_, row) => <ProfitCell row={row} />,
      title: t("profit.columns.profit"),
      width: 200,
    },
  ];

  const cells = [totals.revenue, ...COST_KINDS.map((kind) => totals.costs[kind])];
  const summary = () => (
    <Table.Summary.Row>
      <Table.Summary.Cell index={0}><strong>{totalLabel(totals.rows)}</strong></Table.Summary.Cell>
      {cells.map((value, index) => (
        <Table.Summary.Cell align="right" className="tabular-nums" index={index + 1} key={columns[index + 1].key}>
          <strong>{amount(value)}</strong>
        </Table.Summary.Cell>
      ))}
      <Table.Summary.Cell index={cells.length + 1} />
      <Table.Summary.Cell align="right" className="tabular-nums" index={cells.length + 2}>
        <strong>{totals.profit === null ? "—" : amount(totals.profit)}</strong>
      </Table.Summary.Cell>
    </Table.Summary.Row>
  );

  return (
    <>
      <BaseTable<T>
        columns={columns}
        emptyText={<EmptyState title={emptyText} />}
        onRowClick={onRowClick}
        queryResult={{ error: report.error, isFetching: report.isFetching, refetch: report.refetch }}
        rowKey="key"
        tableProps={{
          dataSource: rows,
          loading: report.isLoading || (report.rows === undefined && !report.error),
          pagination,
          ...(totals.rows > 0 ? { summary } : {}),
        }}
      />
      {totals.foreign > 0 ? (
        <Typography.Paragraph className="table-card__note" type="secondary">
          {t("profit.foreign", { count: totals.foreign })}
        </Typography.Paragraph>
      ) : null}
    </>
  );
};
