/** Fetches payment attempts only for the selected driver when this tab opens. */
import { RAW_RESPONSE_META } from "@/types/apiClient.types";
import { useCan, useCustom } from "@refinedev/core";
import { Alert, Select, Space, Table } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { EmptyState } from "@/components/EmptyState";
import { QueryErrorState } from "@/components/ErrorStates";
import { StatusTag } from "@/components/StatusTag";
import { statusTone } from "@/components/statusTone";
import { financialAmount } from "@/formatters/financialDisplay";
import { formatDateTime } from "@/formatters/dateTime";
import type { ApiHttpError } from "@/utils/httpError";
import type { PayrollItem, PayrollPayment, PayrollRun } from "@/types/payroll/payroll.dto";
import { ConfirmActionModal } from "@/components/ConfirmActionModal";
import { PayrollActionError } from "@/features/payroll/components/PayrollActions";
import { usePayrollPaymentActions } from "@/features/payroll/hooks/usePayrollPaymentActions";
import { SchedulePayrollPaymentModal } from "@/features/payroll/components/SchedulePayrollPaymentModal";
import { maskPaymentReference } from "@/features/payroll/utils/paymentDisplay";
import { payrollApi, payrollKeys } from "@/features/payroll/api/payroll.api";
import { PayrollReason } from "@/components/payroll/PayrollReason";
import { PAYROLL_RECONCILIATION_REASONS } from "@/constants/payrollReasons";

function PaymentAttempts({ item, run }: { item: PayrollItem; run: PayrollRun }) {
  const { t, i18n } = useTranslation(); const { tenant } = useCurrentTenant(); const access = useCan({ resource: "payroll", action: "PAYROLL_VIEW" });
  const query = useCustom<PayrollPayment[], ApiHttpError>({ url: payrollApi.payments(item.id), method: "get", meta: RAW_RESPONSE_META, errorNotification: false,
    queryOptions: { enabled: Boolean(tenant?.tenantKey && access.data?.can), queryKey: payrollKeys.payments(tenant?.tenantKey, item.id) } });
  const actions = usePayrollPaymentActions(run, item, query.isSuccess ? query.data?.data : undefined);
  if (query.isError) return <QueryErrorState description={query.error.message} onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  return <Space direction="vertical" style={{ width: "100%" }}><PayrollActionError error={actions.error} />
    <SchedulePayrollPaymentModal item={item} actions={actions} retry={(query.data?.data ?? []).some((payment) => payment.status === "FAILED")} />
    <Table rowKey="id" dataSource={query.data?.data ?? []} loading={query.isLoading || query.isFetching} pagination={false} scroll={{ x: 920 }} locale={{ emptyText: query.isLoading ? null : <EmptyState /> }} columns={[
    { title: t("payroll.attempt"), dataIndex: "attemptNumber", width: 80 },
    { title: t("payroll.paymentStatus"), dataIndex: "status", width: 130, render: (value: string) => <StatusTag tone={statusTone(value)} label={t(`payroll.paymentStates.${value}`, { defaultValue: value })} /> },
    { title: t("loads.financial.amount"), width: 120, render: (_, row) => financialAmount(row.amount, row.currency, i18n.language) },
    { title: t("payroll.provider"), dataIndex: "providerKey", width: 120, render: (value: string | null) => value ?? "—" },
    { title: t("payroll.reference"), dataIndex: "providerReference", width: 140, render: maskPaymentReference },
    { title: t("payroll.failure"), width: 180, render: (_, row) => row.failureCode ? <Alert type="error" message={Object.hasOwn(PAYROLL_RECONCILIATION_REASONS, row.failureCode) ? <PayrollReason reason={row.failureCode} /> : i18n.exists(`payroll.errors.${row.failureCode}`) ? t(`payroll.errors.${row.failureCode}`) : (row.failureMessage ?? <PayrollReason reason={row.failureCode} />)} description={row.failureCode} /> : "—" },
    ...(["scheduledAt", "succeededAt"] as const).map((field) => ({ title: t(`payroll.${field}`), dataIndex: field, width: 150, render: (value: string | null) => formatDateTime(value, { locale: i18n.language }) })),
    { title: t("common.actions"), width: 140, fixed: "right" as const, render: (_, payment) => actions.canDispatch(payment) ? <ConfirmActionModal disabled={actions.pending} title={t("payroll.dispatchPayment")} triggerLabel={t("payroll.dispatchPayment")} triggerAriaLabel={t("payroll.dispatchPayment")} description={t("payroll.paymentConfirm")} onConfirm={async () => { await actions.execute({ action: "dispatch", payment }); }} /> : "—" },
  ]} /></Space>;
}
export function PayrollPaymentsPanel({ run }: { run: PayrollRun }) {
  const items = run.items;
  const { t } = useTranslation(); const [selectedId, setSelectedId] = useState(items[0]?.id); const selected = items.find((item) => item.id === selectedId);
  if (items.length === 0) return <EmptyState />;
  return <Space direction="vertical" style={{ width: "100%" }}><label htmlFor="payroll-payment-driver">{t("settlements.driver")}</label>
    <Select id="payroll-payment-driver" value={selectedId} onChange={setSelectedId} style={{ width: "100%" }} options={items.map((item) => ({ value: item.id, label: item.driverId }))} />
    {selected && <PaymentAttempts key={selected.id} item={selected} run={run} />}
  </Space>;
}
