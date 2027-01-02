/** Hủy phiếu thu đang chờ, bắt buộc có lý do. */
import { useNotification } from "@refinedev/core";
import { Form, Input } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { PaymentAccess } from "@/components/payments/PaymentAccess";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { usePaymentCommand } from "@/hooks/payments/usePaymentCommand";
import type { Payment } from "@/types/payments/payments.types";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

const FORM_ID = "payment-cancel-form";
/** Số chữ backend nhận. */
const REASON_MAX = 1000;

interface PaymentCancelProps {
  onClose: () => void;
  payment: Payment;
}

const CancelDialog = ({ onClose, payment }: PaymentCancelProps) => {
  const { t } = useTranslation();
  const { money } = useCustomerFormat();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<{ reason: string }>();
  const discard = useFormDiscardConfirm(form, onClose);
  const problem = useSubmitError(form);
  const { open: notify } = useNotification();
  const { isSaving, run } = usePaymentCommand();
  const text = (key: string, values?: Record<string, number | string>) => t(`payments.cancel.${key}`, values);

  const cancel = ({ reason }: { reason: string }) =>
    guard(async () => {
      problem.clear();
      const saved = await run((commands) => commands.cancel(payment.id, reason), { onError: problem.fail, payment });
      if (!saved) return;
      notify?.({ message: text("done"), type: "success" });
      onClose();
    });

  return (
    <ResourceModalFrame
      cancelText={text("keep")}
      confirmLoading={isSaving}
      errorAlert={problem.message}
      formId={FORM_ID}
      okButtonProps={{ danger: true }}
      okText={text("confirm")}
      onCancel={discard.onCancel}
      open
      size="compact"
      subtitle={text("text", { number: payment.invoiceNumber ?? "" })}
      title={text("title", { amount: money(Number(payment.amountAmount), payment.amountCurrency) })}
    >
      <Form<{ reason: string }>
        disabled={isSaving}
        form={form}
        id={FORM_ID}
        layout="vertical"
        onFinish={(values) => void cancel(values)}
        onKeyDown={preventEnterSubmit}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Form.Item
          label={text("reason")}
          name="reason"
          rules={[{ message: text("reasonRequired"), required: true, whitespace: true }]}
        >
          <Input.TextArea maxLength={REASON_MAX} placeholder={text("reasonHint")} rows={3} />
        </Form.Item>
      </Form>
    </ResourceModalFrame>
  );
};

export const PaymentCancelModal = ({ isOpen, onClose, payment }: PaymentCancelProps & { isOpen: boolean }) =>
  isOpen ? (
    <PaymentAccess action="PAYMENT_CANCEL">
      <CancelDialog onClose={onClose} payment={payment} />
    </PaymentAccess>
  ) : null;
