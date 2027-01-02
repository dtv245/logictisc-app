/** Nút ở đầu trang bảng lương: việc cần làm tiếp của bước đang ở (`main`), và các lệnh còn lại. */
import { CheckOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import type { PayrollActionsResult } from "@/hooks/payroll/usePayrollActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollRun } from "@/types/payroll/payroll.dto";
import { payrollTotal } from "@/utils/payroll/payrollRows";

const COMMANDS = ["recalculate", "submit-review", "approve", "lock"] as const;

interface PayrollActionsProps {
  actions: PayrollActionsResult;
  main?: boolean;
  run: PayrollRun;
}

export const PayrollActions = ({ actions, main = false, run }: PayrollActionsProps) => {
  const { t } = useTranslation();
  const { money } = usePayrollText();
  const allowed = COMMANDS.filter(actions.canExecute);
  // Lệnh cuối là việc đi tới bước sau, nên là nút chính.
  const commands = main ? allowed.slice(-1) : allowed.slice(0, -1);
  const values = { amount: money(payrollTotal(run.items, "net"), run.currency), count: run.items.length };

  return (
    <>
      {commands.map((command) => {
        const label = t(`payrollRuns.actions.${command}`);
        return (
          <ConfirmActionModal
            buttonType={main ? "primary" : "default"}
            confirmLabel={label}
            description={t(`payrollRuns.confirm.${command}`, values)}
            disabled={actions.pending}
            key={command}
            onConfirm={async () => {
              // Lỗi hiện trên trang (`CommandError`), nên hộp hỏi đóng lại để thấy được.
              await actions.execute({ action: command }).catch(() => undefined);
            }}
            title={label}
            triggerAriaLabel={label}
            triggerLabel={command === "approve" ? <><CheckOutlined /> {label}</> : label}
          />
        );
      })}
    </>
  );
};
