/** Phiếu lương của một tài xế mở ngay trên bảng lương, kèm việc chi trả khi đã khóa sổ. */
import { DownloadOutlined } from "@ant-design/icons";
import { Button, Collapse, Flex, Typography } from "antd";
import { useCan } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

import type { PayslipDownloader } from "@/api/payslips/payslip.api";
import { PayrollPayments } from "@/components/payroll/PayrollPayments";
import { CommandError } from "@/components/ui/CommandError";
import { PayrollRules } from "@/components/ui/PayrollRules";
import { PayslipFigures } from "@/components/ui/PayslipFigures";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { StatusTag } from "@/components/ui/StatusTag";
import { routes, settlementPath } from "@/constants/routes";
import { usePayrollPayslips } from "@/hooks/payroll/usePayrollPayslips";
import type { PayrollItem, PayrollRun } from "@/types/payroll/payroll.dto";
import { readPayrollResolution } from "@/utils/payroll/payroll.snapshot";
import { payrollReasonText } from "@/utils/payroll/payrollReason";
import { isPayrollLocked, payrollAmounts } from "@/utils/payroll/payrollRows";
import { statusTone } from "@/utils/status/statusTone";

interface PayrollDrawerProps {
  download?: PayslipDownloader;
  /** Phần lương đang xem; không có thì ngăn đóng. */
  item?: PayrollItem;
  name: string;
  onClose: () => void;
  run: PayrollRun;
}

export const PayrollDrawer = ({ download, item, name, onClose, run }: PayrollDrawerProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const settlements = useCan({ action: "SETTLEMENT_VIEW", resource: "settlements" });
  const payslips = usePayrollPayslips(run, download);
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.slip.${key}`, values);
  const isLocked = isPayrollLocked(run.status);
  const close = () => {
    payslips.clearError();
    onClose();
  };

  return (
    <QuickViewDrawer
      footer={item ? (
        <>
          {payslips.canOpen ? (
            <Button
              disabled={payslips.pending === "download"}
              loading={payslips.pending === "open"}
              onClick={() => void payslips.open(item, (id) => navigate(routes.payslipShow.replace(":id", encodeURIComponent(id))))}
            >
              {text("open")}
            </Button>
          ) : null}
          <Button
            disabled={!payslips.canDownload || payslips.pending === "open"}
            icon={<DownloadOutlined />}
            loading={payslips.pending === "download"}
            onClick={() => void payslips.downloadPdf(item)}
            type="primary"
          >
            {text("download")}
          </Button>
        </>
      ) : null}
      onClose={close}
      open={Boolean(item)}
      tag={item && isLocked ? (
        <StatusTag label={t(`payrollRuns.itemStatus.${item.status}`, { defaultValue: item.status })} tone={statusTone(item.status, "payouts")} />
      ) : null}
      title={item ? text("title", { name }) : ""}
    >
      {item ? (
        <Flex gap={16} vertical>
          <CommandError error={payslips.error} />
          <PayslipFigures amounts={payrollAmounts(item)} currency={item.currency} />
          {item.validationReason ? <Typography.Text type="warning">{payrollReasonText(item.validationReason, t)}</Typography.Text> : null}
          <Flex gap={4} vertical>
            <Typography.Text type="secondary">{text("sources", { count: item.settlementIds.length })}</Typography.Text>
            {settlements.data?.can === true ? (
              <Flex gap={12} wrap>
                {item.settlementIds.map((id, index) => (
                  <Link key={id} to={settlementPath(id)}>{text("settlement", { index: index + 1 })}</Link>
                ))}
              </Flex>
            ) : null}
          </Flex>
          {isLocked ? <PayrollPayments item={item} key={item.id} run={run} /> : <Typography.Text type="secondary">{text("beforeLock")}</Typography.Text>}
          <Collapse
            ghost
            items={[{
              children: (
                <PayrollRules
                  jurisdiction={item.jurisdiction}
                  policyVersion={item.policyVersion}
                  source={readPayrollResolution(item.calculationSnapshotJson)?.source}
                  workerClassification={item.workerClassification}
                />
              ),
              key: "rules",
              label: text("rules"),
            }]}
          />
        </Flex>
      ) : null}
    </QuickViewDrawer>
  );
};
