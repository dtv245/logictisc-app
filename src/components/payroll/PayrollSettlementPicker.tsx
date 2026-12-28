/** Chọn các quyết toán đã khóa của một kỳ để đưa vào bảng lương. */
import { Alert, Button, Table, Typography, type TableColumnsType } from "antd";
import Decimal from "decimal.js";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { usePayrollSettlements } from "@/hooks/payroll/usePayrollSettlements";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { isUuid } from "@/utils/validation/uuid";

interface PayrollSettlementPickerProps {
  currency: string;
  onChange?: (value: DriverSettlementView[]) => void;
  payPeriodId: string;
  value?: DriverSettlementView[];
}

export const PayrollSettlementPicker = ({ currency, onChange, payPeriodId, value = [] }: PayrollSettlementPickerProps) => {
  const { t } = useTranslation();
  const { driver, money } = useSettlementText();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const query = usePayrollSettlements(payPeriodId, page, pageSize);
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.form.${key}`, values);
  if (!isUuid(payPeriodId)) return <Typography.Text type="secondary">{text("choosePeriod")}</Typography.Text>;
  if (!query.checkingAccess && !query.allowed) return <Alert message={text("settlementsHidden")} showIcon type="warning" />;
  if (query.isError) {
    return (
      <Alert
        action={<Button onClick={() => void query.refetch()} size="small">{t("actions.retry")}</Button>}
        message={text("settlementsFailed")}
        showIcon
        type="error"
      />
    );
  }

  const selected = new Map(value.map((settlement) => [settlement.id, settlement]));
  const canPick = (settlement: DriverSettlementView) =>
    settlement.status === "LOCKED" && settlement.payPeriodId === payPeriodId && settlement.currency.toUpperCase() === currency.toUpperCase();
  const toggle = (settlements: readonly DriverSettlementView[], isChecked: boolean) => {
    for (const settlement of settlements) {
      if (isChecked) selected.set(settlement.id, settlement);
      else selected.delete(settlement.id);
    }
    onChange?.([...selected.values()]);
  };
  const columns: TableColumnsType<DriverSettlementView> = [
    { key: "driver", render: (_, settlement) => driver(settlement), title: t("driverSettlements.columns.driver") },
    { key: "type", render: (_, { settlementType }) => t(`driverSettlements.types.${settlementType}`, { defaultValue: settlementType }), title: t("driverSettlements.columns.type") },
    {
      align: "right",
      className: "tabular-nums",
      key: "net",
      render: (_, settlement) => money(settlement.settlementNet, settlement.currency),
      title: t("driverSettlements.columns.net"),
    },
  ];
  const total = value.reduce((sum, { settlementNet }) => sum.plus(settlementNet), new Decimal(0));

  return (
    <>
      <Table<DriverSettlementView>
        columns={columns}
        dataSource={query.data?.data ?? []}
        loading={query.isFetching || query.checkingAccess}
        locale={{
          emptyText: <EmptyState action={<LinkButton to={routes.resources.settlements.list}>{text("openSettlements")}</LinkButton>} title={text("noSettlement")} />,
        }}
        pagination={{
          current: page,
          hideOnSinglePage: true,
          onChange: (next, size) => {
            setPage(size === pageSize ? next : 1);
            setPageSize(size);
          },
          pageSize,
          total: query.data?.meta.pagination.total ?? 0,
        }}
        rowKey="id"
        rowSelection={{
          getCheckboxProps: (settlement) => ({ "aria-label": text("select", { name: driver(settlement) }), disabled: !canPick(settlement) }),
          onSelect: (settlement, isChecked) => toggle([settlement], isChecked),
          onSelectAll: (isChecked, _rows, changed) => toggle(changed, isChecked),
          preserveSelectedRowKeys: true,
          selectedRowKeys: [...selected.keys()],
        }}
        scroll={{ x: "max-content" }}
        size="small"
      />
      {value.length > 0 ? <Typography.Text>{text("selected", { amount: money(total, currency), count: value.length })}</Typography.Text> : null}
    </>
  );
};
