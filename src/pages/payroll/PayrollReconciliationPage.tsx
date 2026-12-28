/** Các lần chi trả mà ngân hàng báo khác với app, chờ người phụ trách ghi kết quả theo sao kê. */
import { useCan, useCustom, useDataProvider } from "@refinedev/core";
import { useQueryClient } from "@tanstack/react-query";
import { Card, Skeleton, Table, Typography, type TableColumnsType } from "antd";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { payrollApi } from "@/api/payroll/payroll.api";
import { ReconcilePayrollPaymentModal } from "@/components/payroll/ReconcilePayrollPaymentModal";
import { CommandError } from "@/components/ui/CommandError";
import { EmptyState } from "@/components/ui/EmptyState";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { RAW_RESPONSE_META } from "@/constants/api";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { routes } from "@/constants/routes";
import { usePayrollPaymentActions } from "@/hooks/payroll/usePayrollPaymentActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiHttpError } from "@/lib/httpError";
import type { PayrollCasesPage, PayrollReconciliationCase } from "@/types/payroll/payroll.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { maskPaymentReference } from "@/utils/payroll/paymentDisplay";
import { payrollReasonText } from "@/utils/payroll/payrollReason";
import { normalizePage, normalizePageSize } from "@/utils/http/querySerializer";
import { statusTone } from "@/utils/status/statusTone";

export const PayrollReconciliationPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { money, time } = usePayrollText();
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "payroll", action: "PAYROLL_VIEW" });
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const getDataProvider = useDataProvider();
  const page = normalizePage(Number(searchParams.get("current"))) - 1;
  const size = normalizePageSize(Number(searchParams.get("pageSize") ?? DEFAULT_LIST_PAGE_SIZE));
  const urlState = searchParams.toString();
  const actions = usePayrollPaymentActions();

  useEffect(() => {
    const next = new URLSearchParams(urlState);
    next.set("current", String(page + 1));
    next.set("pageSize", String(size));
    if (next.toString() !== urlState) setSearchParams(next, { replace: true });
  }, [page, setSearchParams, size, urlState]);

  const query = useCustom<PayrollCasesPage, ApiHttpError>({ url: payrollApi.reconciliationCases, method: "get", meta: RAW_RESPONSE_META, config: { query: { page, size } }, errorNotification: false,
    queryOptions: { enabled: Boolean(tenant?.tenantKey && access.data?.can), keepPreviousData: true, staleTime: 30_000,
      queryKey: ["payroll", tenant?.tenantKey, "reconciliation-cases", { page, size }] } });

  const total = query.data?.data.totalElements ?? 0;
  useEffect(() => {
    if (!query.data || total <= (page + 1) * size || !tenant?.tenantKey || access.data?.can !== true) return;
    const nextPage = page + 1;
    const queryKey = ["payroll", tenant.tenantKey, "reconciliation-cases", { page: nextPage, size }] as const;
    void queryClient.prefetchQuery(
      queryKey,
      (context) => getDataProvider().custom!<PayrollCasesPage>({
        url: payrollApi.reconciliationCases,
        method: "get",
        query: { page: nextPage, size },
        meta: { ...RAW_RESPONSE_META, queryContext: context },
      }),
      { staleTime: 30_000 },
    );
  }, [access.data?.can, getDataProvider, page, query.data, queryClient, size, tenant?.tenantKey, total]);

  const handlePaginationChange = useCallback((nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("current", String(nextSize === size ? nextPage : 1));
    params.set("pageSize", String(nextSize));
    setSearchParams(params);
  }, [searchParams, setSearchParams, size]);

  if (access.isLoading) return <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>;
  if (access.data?.can !== true) return <ForbiddenState />;
  const text = (key: string) => t(`payrollRuns.cases.${key}`);
  const title = text("title");

  const columns: TableColumnsType<PayrollReconciliationCase> = [
    { dataIndex: "occurredAt", key: "time", render: (value: string | null) => time(value), title: text("time") },
    {
      align: "right",
      className: "tabular-nums",
      key: "amount",
      render: (_, { amount, currency }) => <strong>{money(amount, currency)}</strong>,
      title: text("amount"),
    },
    {
      dataIndex: "paymentStatus",
      key: "state",
      render: (value: string) => (
        <StatusTag label={t(`payrollRuns.pay.states.${value}`, { defaultValue: value })} tone={statusTone(value, "payouts")} />
      ),
      title: text("state"),
    },
    { dataIndex: "providerReference", key: "reference", render: maskPaymentReference, title: text("reference") },
    { dataIndex: "reason", key: "reason", render: (reason: string | null) => (reason ? payrollReasonText(reason, t) : "—"), title: text("reason") },
    {
      align: "right",
      key: "actions",
      render: (_, evidenceCase) => <ReconcilePayrollPaymentModal actions={actions} evidenceCase={evidenceCase} key={evidenceCase.caseEventId} />,
      title: "",
    },
  ];

  return (
    <main className="resource-list-page" data-testid="payroll-reconciliation-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.payroll"), <Link key="entry" to={routes.payroll}>{t("payrollRuns.title.plain")}</Link>, title]}
        onBack={() => navigate(routes.payroll)}
        showTitle
        title={title}
      />
      <CommandError error={actions.error} />
      {query.isError ? (
        <QueryErrorState description={apiErrorText(query.error, t, t("crud.loadError"))} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <Card className="table-card">
          <Typography.Paragraph className="table-card__note" type="secondary">{text("text")}</Typography.Paragraph>
          <Table<PayrollReconciliationCase>
            columns={columns}
            dataSource={query.data?.data.content ?? []}
            loading={query.isLoading || query.isFetching}
            locale={{ emptyText: query.isLoading ? null : <EmptyState title={text("empty")} /> }}
            pagination={{
              current: page + 1,
              pageSize: size,
              total,
              responsive: true,
              ...createListPaginationConfig(t),
              onChange: handlePaginationChange,
            }}
            rowKey="caseEventId"
            scroll={{ x: "max-content" }}
            size="middle"
          />
        </Card>
      )}
    </main>
  );
};
