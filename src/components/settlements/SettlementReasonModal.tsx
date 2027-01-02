/** Trả quyết toán về bước kiểm tra hoặc đảo quyết toán; việc nào cũng bắt buộc ghi lý do. */
import { Form, Input } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { UseSettlementActionsResult } from "@/hooks/settlements/useSettlementActions";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

export type ReasonAction = "requireValidation" | "reversal";

const FORM_ID = "settlement-reason-form";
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
  const problem = useSubmitError(form);
  const text = (key: string) => t(`driverSettlements.reason.${action}.${key}`);

  const submit = ({ reason }: { reason: string }) =>
    guard(async () => {
      problem.clear();
      try {
        const result = await actions.execute({ action, payload: { reason: reason.trim() } });
        if (result) onDone(result);
      } catch (error) {
        problem.fail(error);
      }
    });

  return (
    <ResourceModalFrame
      confirmLoading={actions.pending}
      errorAlert={problem.message}
      formId={FORM_ID}
      okButtonProps={{ danger: action === "reversal" }}
      okText={text("submit")}
      onCancel={() => {
        if (!actions.pending) discard.onCancel();
      }}
      open
      size="compact"
      subtitle={text("text")}
      title={t(`driverSettlements.actions.${action}`)}
    >
      <Form
        form={form}
        id={FORM_ID}
        initialValues={{ reason: initialReason }}
        layout="vertical"
        onFinish={(values) => void submit(values)}
        onKeyDown={preventEnterSubmit}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Form.Item
          label={text("label")}
          name="reason"
          rules={[{ message: t("driverSettlements.reason.required"), required: true, whitespace: true }]}
        >
          <Input.TextArea maxLength={MAX_LENGTH[action]} placeholder={text("hint")} rows={3} />
        </Form.Item>
      </Form>
    </ResourceModalFrame>
  );
};
