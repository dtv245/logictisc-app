/** Hủy phiếu thu đang chờ, bắt buộc có lý do. */
import { useNotification } from "@refinedev/core";
import { Alert, Button, Flex, Form, Input, Modal, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { PaymentAccess } from "@/components/payments/PaymentAccess";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { usePaymentCommand } from "@/hooks/payments/usePaymentCommand";
import type { Payment } from "@/types/payments/payments.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

interface PaymentCancelProps {
  onClose: () => void;
  payment: Payment;
}

const CancelForm = ({ onClose, payment }: PaymentCancelProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<{ reason: string }>();
  const discard = useFormDiscardConfirm(form, onClose);
  const { open: notify } = useNotification();
  const { error, isSaving, run } = usePaymentCommand();

  const cancel = ({ reason }: { reason: string }) =>
    guard(async () => {
      const saved = await run((commands) => commands.cancel(payment.id, reason), { payment });
      if (!saved) return;
      notify?.({ message: t("payments.cancel.done"), type: "success" });
      onClose();
    });

  return (
    <Form<{ reason: string }> disabled={isSaving} form={form} layout="vertical" onFinish={(values) => void cancel(values)} onKeyDown={preventEnterSubmit}>
      <Typography.Paragraph>{t("payments.cancel.text", { number: payment.invoiceNumber ?? "" })}</Typography.Paragraph>
      <Form.Item
        label={t("payments.cancel.reason")}
        name="reason"
        rules={[{ message: t("payments.cancel.reasonRequired"), required: true, whitespace: true }]}
      >
        <Input.TextArea autoFocus maxLength={1000} placeholder={t("payments.cancel.reasonHint")} rows={3} />
      </Form.Item>
      {error ? <Alert message={apiErrorText(error, t, t("queryError.title"))} showIcon style={{ marginBottom: 16 }} type="error" /> : null}
      <Flex gap={8} justify="flex-end" wrap>
        <Button onClick={discard.onCancel}>{t("payments.cancel.keep")}</Button>
        <Button danger htmlType="submit" loading={isSaving} type="primary">{t("payments.cancel.confirm")}</Button>
      </Flex>
    </Form>
  );
};

export const PaymentCancelModal = ({ isOpen, onClose, payment }: PaymentCancelProps & { isOpen: boolean }) => {
  const { t } = useTranslation();
  const { money } = useCustomerFormat();
  return (
    <Modal
      destroyOnHidden
      footer={null}
      onCancel={onClose}
      open={isOpen}
      title={t("payments.cancel.title", { amount: money(Number(payment.amountAmount), payment.amountCurrency) })}
    >
      <PaymentAccess action="PAYMENT_CANCEL">
        <CancelForm onClose={onClose} payment={payment} />
      </PaymentAccess>
    </Modal>
  );
};
