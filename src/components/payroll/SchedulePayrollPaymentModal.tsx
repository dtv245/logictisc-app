/** Hẹn chi trả đúng số thực nhận của bảng lương đã khóa, qua ngân hàng hoặc cổng chi trả đã khai báo. */
import { Button, Form, Input, Modal, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";

import { CommandError } from "@/components/ui/CommandError";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { PayrollPaymentActionsResult } from "@/hooks/payroll/usePayrollPaymentActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { ApiHttpError } from "@/lib/httpError";
import type { PayrollItem, SchedulePayrollPaymentPayload } from "@/types/payroll/payroll.dto";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

type PaymentForm = Omit<SchedulePayrollPaymentPayload, "idempotencyKey">;

const isFormField = (name: unknown): name is keyof PaymentForm =>
  typeof name === "string" && ["paymentMethod", "providerKey", "destinationReference"].includes(name);

interface SchedulePayrollPaymentModalProps {
  actions: PayrollPaymentActionsResult;
  item: PayrollItem;
  /** Lần trước bị lỗi, đang hẹn trả lại. */
  retry: boolean;
}

export const SchedulePayrollPaymentModal = ({ actions, item, retry }: SchedulePayrollPaymentModalProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const { money } = usePayrollText();
  const [form] = Form.useForm<PaymentForm>();
  const [isOpen, setIsOpen] = useState(false);
  const discard = useFormDiscardConfirm(form, () => {
    form.resetFields();
    setIsOpen(false);
  });
  // Giữ nguyên khóa khi gửi lại sau lỗi, để backend không ghi hai lần trả.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const method = Form.useWatch("paymentMethod", form);
  if (!actions.canSchedule) return null;
  const text = (key: string) => t(`payrollRuns.pay.${key}`);
  const title = text(retry ? "retry" : "schedule");

  const submit = (values: PaymentForm) =>
    guard(async () => {
      const destination = values.destinationReference?.trim();
      try {
        const payment = await actions.execute({
          action: "schedule",
          itemId: item.id,
          payload: {
            idempotencyKey,
            paymentMethod: values.paymentMethod,
            providerKey: values.providerKey.trim(),
            ...(destination ? { destinationReference: destination } : {}),
          },
        });
        if (!payment) return;
        setIsOpen(false);
        form.resetFields();
        setIdempotencyKey(crypto.randomUUID());
      } catch (error) {
        // Lỗi chung đã hiện trong hộp thoại, ở đây chỉ gắn lỗi vào từng ô.
        if (!(error instanceof ApiHttpError) || !error.errors) return;
        applyBackendFieldErrors({
          scrollToField: (name, options) => {
            if (isFormField(name)) form.scrollToField(name, options);
          },
          setFields: (fields) => form.setFields(fields.flatMap(({ errors, name }) => (isFormField(name) ? [{ errors, name }] : []))),
        }, error.errors);
      }
    });

  return (
    <>
      <Button disabled={actions.pending} onClick={() => setIsOpen(true)}>{title}</Button>
      <Modal
        cancelButtonProps={{ disabled: actions.pending }}
        cancelText={t("actions.cancel")}
        closable={!actions.pending}
        confirmLoading={actions.pending}
        keyboard={!actions.pending}
        maskClosable={!actions.pending}
        okText={title}
        onCancel={discard.onCancel}
        onOk={form.submit}
        open={isOpen}
        title={title}
      >
        <Typography.Paragraph>
          <Typography.Text strong style={{ fontSize: 20 }}>{money(item.netAmount, item.currency)}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{text("scheduleNote")}</Typography.Text>
        </Typography.Paragraph>
        <CommandError error={actions.error} />
        <Form form={form} layout="vertical" onFinish={(values) => void submit(values)} onKeyDown={preventEnterSubmit}>
          <Form.Item
            label={text("method")}
            name="paymentMethod"
            rules={[
              { required: true },
              allowedEnumRule(["BANK_TRANSFER", "STRIPE"], t("forms.enum.legacyValue")),
            ]}
          >
            <EnumSelect options={(["BANK_TRANSFER", "STRIPE"] as const).map((value) => ({ label: text(`methods.${value}`), value }))} />
          </Form.Item>
          <Form.Item label={text("provider")} name="providerKey" rules={[{ max: 100, required: true, whitespace: true }]}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item label={text("destination")} name="destinationReference" rules={[{ max: 200, required: method === "BANK_TRANSFER", whitespace: true }]}>
            <Input.Password autoComplete="off" maxLength={200} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};
