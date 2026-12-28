/** Trả quyết toán về bước kiểm tra hoặc đảo quyết toán; việc nào cũng bắt buộc ghi lý do. */
import { Form, Input, Modal, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { CommandError } from "@/components/ui/CommandError";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { UseSettlementActionsResult } from "@/hooks/settlements/useSettlementActions";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

export type ReasonAction = "requireValidation" | "reversal";

/** Số chữ backend nhận cho từng lệnh. */
const MAX_LENGTH: Readonly<Record<ReasonAction, number>> = { requireValidation: 1000, reversal: 300 };

interface SettlementReasonModalProps {
  action: ReasonAction;
  actions: UseSettlementActionsResult;
  initialReason?: string;
  onClose: () => void;
  onDone: (settlement: DriverSettlementView) => void;
}

export const SettlementReasonModal = ({ action, actions, initialReason, onClose, onDone }: SettlementReasonModalProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<{ reason: string }>();
  const discard = useFormDiscardConfirm(form, onClose);
  const text = (key: string) => t(`driverSettlements.reason.${action}.${key}`);
  const { error, pending } = actions;

  const submit = ({ reason }: { reason: string }) =>
    guard(async () => {
      try {
        const result = await actions.execute({ action, payload: { reason: reason.trim() } });
        if (result) onDone(result);
      } catch {
        // Lỗi đã có trong `actions.error` và hiện ngay dưới ô lý do; giữ lại chữ đã nhập để gửi lại.
      }
    });

  return (
    <Modal
      cancelButtonProps={{ disabled: pending }}
      cancelText={t("actions.cancel")}
      closable={!pending}
      confirmLoading={pending}
      keyboard={!pending}
      maskClosable={!pending}
      okButtonProps={{ danger: action === "reversal" }}
      okText={text("submit")}
      onCancel={discard.onCancel}
      onOk={form.submit}
      open
      title={t(`driverSettlements.actions.${action}`)}
    >
      <Typography.Paragraph type="secondary">{text("text")}</Typography.Paragraph>
      <Form form={form} initialValues={{ reason: initialReason }} layout="vertical" onFinish={(values) => void submit(values)} onKeyDown={preventEnterSubmit}>
        <Form.Item
          label={text("label")}
          name="reason"
          rules={[{ message: t("driverSettlements.reason.required"), required: true, whitespace: true }]}
        >
          <Input.TextArea autoFocus maxLength={MAX_LENGTH[action]} placeholder={text("hint")} rows={3} />
        </Form.Item>
      </Form>
      <CommandError error={error} />
    </Modal>
  );
};
