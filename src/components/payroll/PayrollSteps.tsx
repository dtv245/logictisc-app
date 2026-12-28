/** Năm bước của bảng lương: tính, gửi duyệt, duyệt, khóa sổ, chi trả. */
import { Card, Steps } from "antd";
import { useTranslation } from "react-i18next";

import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollRun } from "@/types/payroll/payroll.dto";
import { payrollStep } from "@/utils/payroll/payrollRows";

const STEPS = ["calculate", "review", "approve", "lock", "pay"] as const;
/** Câu dưới bước đang làm. */
const DOING = { approve: "waiting", calculate: "check", lock: "toLock", pay: "toPay", review: "toSend" } as const;

export const PayrollSteps = ({ run }: { run: PayrollRun }) => {
  const { t } = useTranslation();
  const { day } = usePayrollText();
  const current = payrollStep(run.status);
  if (current === undefined) return null;
  const text = (key: string) => t(`payrollRuns.steps.${key}`);
  // Backend không trả ngày gửi duyệt, nên bước đó xong thì chỉ có dấu tích.
  const doneAt = { approve: run.approvedAt, calculate: run.calculatedAt, lock: run.lockedAt, pay: run.completedAt, review: null };

  return (
    <Card>
      <Steps
        aria-label={text("label")}
        current={current}
        items={STEPS.map((step, index) => {
          const finishedAt = doneAt[step];
          if (index < current) return { description: finishedAt ? day(finishedAt) : undefined, title: text(step) };
          return { description: text(index === current ? DOING[step] : "notOpen"), title: text(step) };
        })}
        size="small"
        status={run.status === "VALIDATION_REQUIRED" ? "error" : "process"}
      />
    </Card>
  );
};
