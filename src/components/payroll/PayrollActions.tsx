/** Nút ở đầu trang bảng lương: việc cần làm tiếp của bước đang ở, và tính lại khi chưa gửi duyệt. */
import { CheckOutlined } from "@ant-design/icons";
import { Flex } from "antd";
import { useTranslation } from "react-i18next";

import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import type { PayrollActionsResult } from "@/hooks/payroll/usePayrollActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollRun } from "@/types/payroll/payroll.dto";
import { payrollTotal } from "@/utils/payroll/payrollRows";

const COMMANDS = ["recalculate", "submit-review", "approve", "lock"] as const;

export const PayrollActions = ({ actions, run }: { actions: PayrollActionsResult; run: PayrollRun }) => {
  const { t } = useTranslation();
  const { money } = usePayrollText();
  const commands = COMMANDS.filter(actions.canExecute);
  const values = { amount: money(payrollTotal(run.items, "net"), run.currency), count: run.items.length };

  return (
    <Flex gap={8} wrap>
      {commands.map((command, index) => {
        const label = t(`payrollRuns.actions.${command}`);
        return (
          <ConfirmActionModal
            // Nút cuối là việc đi tới bước sau, nên là nút chính.
            buttonType={index === commands.length - 1 ? "primary" : "default"}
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
    </Flex>
  );
};
