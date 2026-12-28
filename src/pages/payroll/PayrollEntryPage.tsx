/** Bảng lương: lập bảng mới từ quyết toán đã khóa, hoặc mở lại bảng đã lập. Backend chưa có danh sách bảng lương. */
import { Card, Col, Row, Skeleton } from "antd";
import { useCan } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import { PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED } from "@/api/payroll/payroll.api";
import { PayrollCalculateCard } from "@/components/payroll/PayrollCalculateCard";
import { RecentPayrolls } from "@/components/payroll/RecentPayrolls";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { payrollPath, routes } from "@/constants/routes";
import { usePayrollActions } from "@/hooks/payroll/usePayrollActions";
import { useRecentPayrolls } from "@/hooks/payroll/useRecentPayrolls";

export const PayrollEntryPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const access = useCan({ resource: "payroll", action: "PAYROLL_VIEW" });
  const actions = usePayrollActions();
  const recent = useRecentPayrolls();
  const open = (id: string) => navigate(payrollPath(id));

  if (access.isLoading) return <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>;
  if (access.data?.can !== true) return <ForbiddenState />;
  const canCalculate = actions.canExecute("calculate");
  const title = t("payrollRuns.title.plain");

  return (
    <main className="resource-list-page" data-testid="payroll-entry-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.payroll"), title]}
        extra={PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED
          ? <LinkButton to={routes.payrollReconciliation}>{t("payrollRuns.actions.reconciliation")}</LinkButton>
          : null}
        showTitle
        title={title}
      />
      <Row gutter={[16, 16]}>
        {canCalculate ? (
          <Col xl={16} xs={24}>
            <PayrollCalculateCard actions={actions} initialPeriodId={searchParams.get("payPeriodId") ?? undefined} onCreated={open} />
          </Col>
        ) : null}
        <Col xl={8} xs={24}>
          <RecentPayrolls ids={recent.ids} onForget={recent.forget} onOpen={open} />
        </Col>
      </Row>
    </main>
  );
};
