/** Per-driver authoritative amounts; unavailable taxes/net never become zero. */
import { Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/statusTone";
import { financialAmount } from "@/utils/formatters/financialDisplay";
import type { PayrollItem } from "@/types/payroll/payroll.dto";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { rolesCan } from "@/providers/access-control-provider/roleMatrix";
import { PayrollJurisdictionSummary } from "@/components/payroll/PayrollJurisdictionSummary";
export function PayrollItemsTable({ items }: { items: PayrollItem[] }) {
  const { t, i18n } = useTranslation();
  const currentUser = useCurrentUser();
  const canManageDriverHrProfile = rolesCan(currentUser.data?.roles, "drivers", "DRIVER_PAYROLL_PROFILE_VIEW");
  const moneyColumns: ColumnsType<PayrollItem> = (["grossAmount", "incomeTaxAmount", "insuranceAmount", "otherDeductionAmount", "reimbursementAmount", "netAmount"] as const).map((field) => ({
    key: field, title: t(`payroll.${field}`), width: 125, align: "right", render: (_, row) => <span data-testid={`${row.id}-${field}`}>{financialAmount(
      ["incomeTaxAmount", "insuranceAmount", "netAmount"].includes(field) && row.taxAvailability !== "AVAILABLE" ? null : row[field], row.currency, i18n.language)}</span>,
  }));
  return <Table rowKey="id" dataSource={items} scroll={{ x: 1000 }} pagination={false} locale={{ emptyText: <EmptyState /> }}
    expandable={{ expandedRowRender: (item) => <PayrollJurisdictionSummary item={item} /> }} columns={[
      {
        title: t("settlements.driver"), dataIndex: "driverId", width: 230, fixed: "left",
        render: (driverId: string) => <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span>{driverId}</span>
          {canManageDriverHrProfile ? <Link to={driverProfileRoutes.payrollProfile.replace(":driverId", encodeURIComponent(driverId))}>{t("driverProfile.actions.openPayrollProfile")}</Link> : null}
        </span>,
      },
      { title: t("finance.workflowStatus"), dataIndex: "status", width: 140, render: (value: string) => <StatusTag tone={statusTone(value, "payroll")} label={t(`payroll.statuses.${value}`, { defaultValue: value })} /> },
      ...moneyColumns,
      { title: t("finance.currency"), dataIndex: "currency", width: 90 },
    ]} />;
}
