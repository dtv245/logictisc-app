/** Lương từng tài xế và dòng cộng; bấm một dòng để xem phiếu lương. */
import { DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Table, Typography, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { StatusTag } from "@/components/ui/StatusTag";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollItem, PayrollRun } from "@/types/payroll/payroll.dto";
import { isPayrollLocked, payrollAmounts, payrollTotal, type PayrollAmounts } from "@/utils/payroll/payrollRows";
import { isPlainRowClick } from "@/utils/crud/rowClick";
import { statusTone } from "@/utils/status/statusTone";

interface PayrollTableProps {
  hasNameError: boolean;
  isLoadingNames: boolean;
  nameOf: (item: PayrollItem) => string;
  onExport: () => void;
  onOpen: (item: PayrollItem) => void;
  onRetryNames: () => void;
  run: PayrollRun;
}

export const PayrollTable = ({ hasNameError, isLoadingNames, nameOf, onExport, onOpen, onRetryNames, run }: PayrollTableProps) => {
  const { t } = useTranslation();
  const { money } = usePayrollText();
  const { currency, items, status } = run;
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.table.${key}`, values);
  const isLocked = isPayrollLocked(status);
  const hasReimbursement = items.some((item) => !payrollAmounts(item).reimbursement?.isZero());
  const figures: (keyof PayrollAmounts)[] = ["gross", ...(hasReimbursement ? (["reimbursement"] as const) : []), "deductions", "net"];

  const columns: TableColumnsType<PayrollItem> = [
    {
      key: "driver",
      render: (_, item) => (
        <Typography.Link onClick={() => onOpen(item)}>{nameOf(item)}</Typography.Link>
      ),
      title: text("driver"),
    },
    ...figures.map((field) => ({
      align: "right" as const,
      className: "tabular-nums",
      key: field,
      render: (_: unknown, item: PayrollItem) => {
        const amount = <span data-testid={`${item.id}-${field}`}>{money(payrollAmounts(item)[field], item.currency)}</span>;
        return field === "net" ? <strong>{amount}</strong> : amount;
      },
      title: text(field),
    })),
    ...(isLocked
      ? [{
          key: "payment",
          render: (_: unknown, item: PayrollItem) => (
            <StatusTag label={t(`payrollRuns.itemStatus.${item.status}`, { defaultValue: item.status })} tone={statusTone(item.status, "payouts")} />
          ),
          title: text("payment"),
        }]
      : []),
  ];

  return (
    <Card
      className="table-card"
      extra={items.length > 0 ? <Button icon={<DownloadOutlined />} onClick={onExport}>{t("payrollRuns.actions.export")}</Button> : null}
      title={text("title", { count: items.length })}
    >
      {hasNameError ? (
        <Alert
          action={<Button onClick={onRetryNames} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          message={text("namesFailed")}
          showIcon
          type="warning"
        />
      ) : null}
      <Table<PayrollItem>
        columns={columns}
        dataSource={items}
        loading={isLoadingNames}
        locale={{ emptyText: <EmptyState /> }}
        onRow={(item) => ({
          onClick: (event) => {
            if (isPlainRowClick(event)) onOpen(item);
          },
          style: { cursor: "pointer" },
        })}
        pagination={false}
        rowKey="id"
        scroll={{ x: "max-content" }}
        size="middle"
        summary={items.length === 0 ? undefined : () => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0}><strong>{text("total")}</strong></Table.Summary.Cell>
            {figures.map((field, index) => (
              <Table.Summary.Cell align="right" className="tabular-nums" index={index + 1} key={field}>
                <strong>{money(payrollTotal(items, field), currency)}</strong>
              </Table.Summary.Cell>
            ))}
            {isLocked ? <Table.Summary.Cell index={figures.length + 1} /> : null}
          </Table.Summary.Row>
        )}
      />
      {isLocked ? <Typography.Paragraph className="table-card__note" type="secondary">{text("locked")}</Typography.Paragraph> : null}
    </Card>
  );
};
