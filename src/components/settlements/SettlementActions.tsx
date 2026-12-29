/** Nút ở đầu trang quyết toán: in bảng công, một việc cần làm tiếp và các việc ít gặp. */
import { DownOutlined, PrinterOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Button, Dropdown } from "antd";
import { useTranslation } from "react-i18next";

import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { LinkButton } from "@/components/ui/LinkButton";
import { preparePayrollPath, recordPath, routes } from "@/constants/routes";
import type { UseSettlementActionsResult } from "@/hooks/settlements/useSettlementActions";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView, SettlementStatus } from "@/types/settlements/settlement.dto";

/** Việc cần thêm thông tin nên mở hộp thoại riêng. */
export type SettlementDialog = "adjustments" | "requireValidation" | "reversal";
const DIALOGS: readonly SettlementDialog[] = ["requireValidation", "adjustments", "reversal"];

/** Việc tiếp theo của từng bước; đang chờ kiểm tra thì vẫn hiện Gửi duyệt nhưng chưa bấm được. */
const NEXT_STEP: Partial<Record<SettlementStatus, "approve" | "lock" | "submitReview">> = {
  APPROVED: "lock",
  CALCULATED: "submitReview",
  IN_REVIEW: "approve",
  VALIDATION_REQUIRED: "submitReview",
};

interface SettlementActionsProps {
  actions: UseSettlementActionsResult;
  onOpenDialog: (dialog: SettlementDialog) => void;
  settlement: DriverSettlementView;
}

/** Nút phụ: hộp chọn các lệnh khác và nút in. */
export const SettlementActions = ({ actions, onOpenDialog, settlement }: SettlementActionsProps) => {
  const { t } = useTranslation();
  const { id, status } = settlement;
  const dialogs = DIALOGS.filter((dialog) => actions.canExecute(dialog) && !(dialog === "requireValidation" && status === "VALIDATION_REQUIRED"));

  return (
    <>
      {dialogs.length > 0 ? (
        <Dropdown
          disabled={actions.pending}
          menu={{
            items: dialogs.map((dialog) => ({
              danger: dialog === "reversal",
              key: dialog,
              label: t(`driverSettlements.actions.${dialog}`),
              onClick: () => onOpenDialog(dialog),
            })),
          }}
          trigger={["click"]}
        >
          <Button>{t("driverSettlements.actions.more")} <DownOutlined /></Button>
        </Dropdown>
      ) : null}
      <LinkButton icon={<PrinterOutlined />} to={recordPath(routes.resources.settlements.print, id)}>
        {t("driverSettlements.actions.print")}
      </LinkButton>
    </>
  );
};

interface SettlementNextStepProps {
  actions: UseSettlementActionsResult;
  /** Số chuyến lệch km cần nhắc lại trước khi gửi duyệt hoặc duyệt. */
  gapCount: number;
  settlement: DriverSettlementView;
}

/** Nút chính: việc cần làm tiếp của bước đang ở. */
export const SettlementNextStep = ({ actions, gapCount, settlement }: SettlementNextStepProps) => {
  const { t } = useTranslation();
  const { money } = useSettlementText();
  const { currency, payPeriodId, settlementNet, status } = settlement;
  const payroll = useCan({ action: "PAYROLL_CALCULATE", resource: "payroll" });
  const next = NEXT_STEP[status];

  return (
    <>
      {status === "LOCKED" && payroll.data?.can === true ? (
        <LinkButton to={preparePayrollPath(payPeriodId)} type="primary">{t("payrollRuns.fromSettlement")}</LinkButton>
      ) : null}
      {next && actions.isPermitted(next) ? (
        <ConfirmActionModal
          buttonType="primary"
          confirmLabel={t(`driverSettlements.actions.${next}`)}
          description={
            <>
              <p>{t(`driverSettlements.confirm.${next}`, { amount: money(settlementNet, currency) })}</p>
              {gapCount > 0 ? <p>{t("driverSettlements.confirm.gaps", { count: gapCount })}</p> : null}
            </>
          }
          disabled={actions.pending || !actions.canExecute(next)}
          onConfirm={async () => {
            // Lỗi hiện trên trang (`CommandError`), nên hộp hỏi đóng lại để thấy được.
            await actions.execute({ action: next }).catch(() => undefined);
          }}
          title={t(`driverSettlements.actions.${next}`)}
          triggerAriaLabel={t(`driverSettlements.actions.${next}`)}
          triggerLabel={t(`driverSettlements.actions.${next}`)}
        />
      ) : null}
    </>
  );
};
