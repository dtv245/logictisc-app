/** Tuổi nợ của cả công ty theo từng khoảng quá hạn. Backend chưa trả tuổi nợ riêng từng khách. */
import { Alert, Button, Card, Skeleton, Table, Typography, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";

import { useReceivablesAging } from "@/hooks/invoices/useInvoiceStats";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { metricValue, REPORT_CURRENCY } from "@/utils/dashboard/reports";

const BUCKETS = ["current", "days1To30", "days31To60", "days61To90", "over90", "noDueDate"] as const;
type Bucket = (typeof BUCKETS)[number];

interface AgingRow {
  key: "amount" | "invoices";
  total: string;
  values: Readonly<Record<Bucket, { isOverdue: boolean; text: string }>>;
}

export const PaymentAgingCard = () => {
  const { t } = useTranslation();
  const { amount, number } = useLoadFormat();
  const { canView, error, isLoading, refetch, report } = useReceivablesAging();
  if (!canView) return null;
  const text = (key: string) => t(`payments.aging.${key}`);

  const moneyOf = (value: number | null) => (value === null ? "—" : amount(value, REPORT_CURRENCY));
  const bucketOf = (id: Bucket) => report?.buckets?.find((bucket) => bucket.id === id);
  const rowOf = (key: AgingRow["key"], total: string, read: (id: Bucket) => string): AgingRow => ({
    key,
    total,
    values: Object.fromEntries(
      BUCKETS.map((id) => [
        id,
        { isOverdue: key === "amount" && id !== "current" && id !== "noDueDate" && Boolean(metricValue(bucketOf(id)?.amount)), text: read(id) },
      ]),
    ) as AgingRow["values"],
  });
  const rows = report
    ? [
        rowOf("amount", moneyOf(metricValue(report.outstandingTotal)), (id) => moneyOf(metricValue(bucketOf(id)?.amount))),
        rowOf("invoices", number(report.invoiceCount ?? 0), (id) => number(bucketOf(id)?.invoiceCount ?? 0)),
      ]
    : [];

  const columns: TableColumnsType<AgingRow> = [
    { key: "name", render: (_, { key }) => text(key), title: "" },
    ...BUCKETS.map((id) => ({
      align: "right" as const,
      className: "tabular-nums",
      key: id,
      render: (_: unknown, { values }: AgingRow) => (
        <Typography.Text style={{ fontSize: "inherit" }} type={values[id].isOverdue ? "danger" : undefined}>{values[id].text}</Typography.Text>
      ),
      title: text(id),
    })),
    { align: "right", className: "tabular-nums", key: "total", render: (_, { total }) => <strong>{total}</strong>, title: text("total") },
  ];

  return (
    <Card className="table-card" title={text("title")}>
      {isLoading ? <Skeleton active className="table-card__state" paragraph={{ rows: 2 }} title={false} /> : null}
      {error ? (
        <Alert
          action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          message={apiErrorText(error, t, t("queryError.title"))}
          showIcon
          type="warning"
        />
      ) : null}
      {report ? (
        <>
          <Table<AgingRow> columns={columns} dataSource={rows} pagination={false} scroll={{ x: "max-content" }} size="middle" />
          <Typography.Paragraph className="table-card__note" type="secondary">{text("note")}</Typography.Paragraph>
        </>
      ) : null}
    </Card>
  );
};
