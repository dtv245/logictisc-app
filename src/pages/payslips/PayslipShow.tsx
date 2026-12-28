/** Một phiếu lương đã phát hành: tài xế xem phiếu của mình, bộ phận lương xem mọi phiếu. */
import { DownloadOutlined } from "@ant-design/icons";
import { useCan, useCustom } from "@refinedev/core";
import { Button, Card, Col, Flex, Row, Skeleton, Typography } from "antd";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { downloadPayslipPdf, payslipApi, payslipKeys, savePayslipPdf, type PayslipDownloader } from "@/api/payslips/payslip.api";
import { CommandError } from "@/components/ui/CommandError";
import { ForbiddenState, NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { PayrollRules } from "@/components/ui/PayrollRules";
import { PayslipFigures } from "@/components/ui/PayslipFigures";
import { RAW_RESPONSE_META } from "@/constants/api";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import type { ApiHttpError } from "@/lib/httpError";
import type { PayslipDto } from "@/types/payslips/payslip.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { payrollAmounts } from "@/utils/payroll/payrollRows";
import { readPayslipSnapshot } from "@/utils/payslips/payslip.snapshot";
import { isUuid } from "@/utils/validation/uuid";

export const PayslipShow = ({ download }: { download?: PayslipDownloader }) => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { day, periodText } = usePayrollText();
  const { tenant } = useCurrentTenant();
  const user = useCurrentUser();
  const access = useCan({ resource: "payslips", action: "PAYSLIP_VIEW" });
  const canView = access.data?.can === true;
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<Error | null>(null);
  const flight = useRef(false);
  const { data, error, isError, isFetching, isLoading, refetch } = useCustom<PayslipDto, ApiHttpError>({
    errorNotification: false,
    meta: RAW_RESPONSE_META,
    method: "get",
    queryOptions: {
      enabled: Boolean(tenant?.tenantKey && user.data?.employeeId && isUuid(id) && canView),
      queryKey: payslipKeys.detail(tenant?.tenantKey, user.data?.employeeId, id ?? ""),
    },
    url: payslipApi.get(id ?? ""),
  });
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.slip.${key}`, values);

  if (!isUuid(id) || error?.statusCode === 404) return <NotFoundState />;
  if ((!access.isLoading && !canView) || error?.statusCode === 403) return <ForbiddenState />;
  if (isError) return <QueryErrorState description={apiErrorText(error, t, t("crud.loadError"))} onRetry={() => void refetch()} retrying={isFetching} />;
  if (access.isLoading || isLoading) return <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>;
  const payslip = data?.data;
  const snapshot = payslip ? readPayslipSnapshot(payslip.snapshotJson) : undefined;
  if (!payslip || !snapshot) return <QueryErrorState description={text("unreadable")} onRetry={() => void refetch()} retrying={isFetching} />;

  const downloadPdf = async () => {
    if (flight.current || !download) return;
    flight.current = true;
    setIsDownloading(true);
    setDownloadError(null);
    try {
      savePayslipPdf(id, await downloadPayslipPdf(id, download));
    } catch (cause) {
      setDownloadError(cause instanceof Error && "code" in cause ? cause : new Error(text("pdfFailed")));
    } finally {
      flight.current = false;
      setIsDownloading(false);
    }
  };

  const { calculation, currency, employeeName, incomeTaxAmount, insuranceAmount, periodEnd, periodStart } = snapshot;
  const amounts = payrollAmounts({
    grossAmount: calculation.grossAmount ?? null,
    incomeTaxAmount: incomeTaxAmount ?? null,
    insuranceAmount: insuranceAmount ?? null,
    netAmount: calculation.netAmount ?? null,
    otherDeductionAmount: calculation.otherDeductionAmount ?? null,
    reimbursementAmount: calculation.reimbursementAmount ?? null,
    taxAvailability: calculation.availability ?? "",
  });

  return (
    <main className="resource-list-page" data-testid="payslip-page">
      <PageHeader
        extra={
          <Button disabled={!download || isDownloading} icon={<DownloadOutlined />} loading={isDownloading} onClick={() => void downloadPdf()} type="primary">
            {text("download")}
          </Button>
        }
        showTitle
        summary={periodText({ endDate: periodEnd, startDate: periodStart })}
        title={employeeName ? text("title", { name: employeeName }) : text("plain")}
      />
      <CommandError error={downloadError} />
      <Row gutter={[16, 16]}>
        <Col xl={14} xs={24}>
          <Card>
            <Flex gap={16} vertical>
              <PayslipFigures amounts={amounts} currency={currency} />
              <Typography.Text type="secondary">{text("issued", { date: day(payslip.issuedAt) })}. {text("notPaid")}</Typography.Text>
            </Flex>
          </Card>
        </Col>
        <Col xl={10} xs={24}>
          <Card title={text("rules")}>
            <PayrollRules
              jurisdiction={calculation.jurisdiction}
              policyVersion={calculation.policyVersion}
              source={calculation.jurisdictionResolution?.source}
              workerClassification={calculation.workerClassification}
            />
          </Card>
        </Col>
      </Row>
    </main>
  );
};
