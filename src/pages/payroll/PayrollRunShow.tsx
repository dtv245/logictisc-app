/** Một bảng lương: xem lương từng tài xế, gửi duyệt, duyệt, khóa sổ rồi chi trả. */
import { Card, Skeleton } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";

import type { PayslipDownloader } from "@/api/payslips/payslip.api";
import { PayrollActions } from "@/components/payroll/PayrollActions";
import { PayrollCheckAlert } from "@/components/payroll/PayrollCheckAlert";
import { PayrollDrawer } from "@/components/payroll/PayrollDrawer";
import { PayrollStatusTag } from "@/components/payroll/PayrollStatusTag";
import { PayrollSteps } from "@/components/payroll/PayrollSteps";
import { PayrollTable } from "@/components/payroll/PayrollTable";
import { CommandError } from "@/components/ui/CommandError";
import { ForbiddenState, NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes } from "@/constants/routes";
import { usePayrollActions } from "@/hooks/payroll/usePayrollActions";
import { usePayrollDrivers } from "@/hooks/payroll/usePayrollDrivers";
import { usePayrollExport } from "@/hooks/payroll/usePayrollExport";
import { usePayrollRun } from "@/hooks/payroll/usePayrollRun";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { usePayrollTitle } from "@/hooks/payroll/usePayrollTitle";
import { useRecentPayrolls } from "@/hooks/payroll/useRecentPayrolls";
import { ApiHttpError } from "@/lib/httpError";
import type { PayrollRun } from "@/types/payroll/payroll.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { isUuid } from "@/utils/validation/uuid";

/** Mã bảng lương đúng dạng mà không có trong hệ thống thì backend trả 400, không phải 404. */
const NOT_FOUND = [400, 404];

const PayrollDetail = ({ download, run }: { download?: PayslipDownloader; run: PayrollRun }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { date } = usePayrollText();
  const actions = usePayrollActions(run);
  const drivers = usePayrollDrivers(run);
  const { remember } = useRecentPayrolls();
  const [openItemId, setOpenItemId] = useState<string>();
  const openItem = run.items.find(({ id }) => id === openItemId);
  const title = usePayrollTitle()(run.payPeriodId);
  const exportExcel = usePayrollExport(run, title, drivers.nameOf);

  useEffect(() => remember(run.id), [remember, run.id]);

  return (
    <div className="resource-list-page" data-testid="payroll-show-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.payroll"), <Link key="entry" to={routes.payroll}>{t("payrollRuns.title.plain")}</Link>, title]}
        extra={<PayrollActions actions={actions} run={run} />}
        onBack={() => navigate(routes.payroll)}
        primary={<PayrollActions actions={actions} main run={run} />}
        summary={t("payrollRuns.summary", { date: date(run.effectiveDate) })}
        tag={<PayrollStatusTag status={run.status} />}
        title={title}
      />
      <CommandError error={actions.error} />
      <PayrollSteps run={run} />
      <PayrollCheckAlert nameOf={drivers.nameOf} run={run} />
      <PayrollTable
        hasNameError={drivers.isError}
        isLoadingNames={drivers.isLoading}
        nameOf={drivers.nameOf}
        onExport={exportExcel}
        onOpen={({ id }) => setOpenItemId(id)}
        onRetryNames={drivers.retry}
        run={run}
      />
      <PayrollDrawer
        download={download}
        item={openItem}
        name={openItem ? drivers.nameOf(openItem) : ""}
        onClose={() => setOpenItemId(undefined)}
        run={run}
      />
    </div>
  );
};

export const PayrollRunShow = ({ download }: { download?: PayslipDownloader }) => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { error, isError, isFetching, isForbidden, isLoading, refetch, run } = usePayrollRun(id);
  const statusCode = error instanceof ApiHttpError ? error.statusCode : undefined;

  if (!isUuid(id) || (statusCode && NOT_FOUND.includes(statusCode))) return <NotFoundState />;
  if (isForbidden || statusCode === 403) return <ForbiddenState />;
  if (isError || (!isLoading && !run)) {
    return <QueryErrorState description={apiErrorText(error, t, t("crud.loadError"))} onRetry={refetch} retrying={isFetching} />;
  }
  if (!run) return <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>;
  return <PayrollDetail download={download} key={run.id} run={run} />;
};
