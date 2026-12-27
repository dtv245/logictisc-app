/** Khung vàng khi backend chưa tính được lương của vài tài xế: vì sao, và sửa ở đâu. */
import { Alert } from "antd";
import { useCan } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { payrollIsValidated } from "@/hooks/payroll/usePayrollActions";
import type { PayrollItem, PayrollRun } from "@/types/payroll/payroll.dto";
import { payrollReasonText } from "@/utils/payroll/payrollReason";
import { payrollAmounts } from "@/utils/payroll/payrollRows";

interface PayrollCheckAlertProps {
  nameOf: (item: PayrollItem) => string;
  run: PayrollRun;
}

export const PayrollCheckAlert = ({ nameOf, run }: PayrollCheckAlertProps) => {
  const { t } = useTranslation();
  const access = useCan({ action: "DRIVER_PAYROLL_PROFILE_VIEW", resource: "drivers" });
  const canOpenProfile = access.data?.can === true;
  if (payrollIsValidated(run)) return null;

  const blocked = run.items.filter((item) => item.validationReason || payrollAmounts(item).net === null);
  return (
    <Alert
      className="action-alert"
      description={
        <>
          {blocked.map((item) => (
            <div key={item.id}>
              {canOpenProfile
                ? <Link to={driverProfileRoutes.payrollProfile.replace(":driverId", encodeURIComponent(item.driverId))}>{nameOf(item)}</Link>
                : <strong>{nameOf(item)}</strong>}
              {item.validationReason ? `: ${payrollReasonText(item.validationReason, t)}` : null}
            </div>
          ))}
          {blocked.length === 0 && run.validationReason ? <div>{payrollReasonText(run.validationReason, t)}</div> : null}
          {run.status === "VALIDATION_REQUIRED" ? <div>{t(`payrollRuns.check.${canOpenProfile ? "next" : "askProfile"}`)}</div> : null}
        </>
      }
      message={blocked.length > 0 ? t("payrollRuns.check.title", { count: blocked.length }) : t("payrollRuns.check.run")}
      showIcon
      type="warning"
    />
  );
};
