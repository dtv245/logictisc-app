/** Hẹn chi trả đúng số thực nhận của bảng lương đã khóa, qua ngân hàng hoặc cổng chi trả đã khai báo. */
import { Button, Form, Input, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { PayrollPaymentActionsResult } from "@/hooks/payroll/usePayrollPaymentActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollItem, SchedulePayrollPaymentPayload } from "@/types/payroll/payroll.dto";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

type PaymentForm = Omit<SchedulePayrollPaymentPayload, "idempotencyKey">;

const FORM_ID = "payroll-schedule-form";
const CODE_FIELDS = { PAYMENT_DESTINATION_NOT_CONFIGURED: "destinationReference" } as const;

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
  const problem = useSubmitError(form, { codeFields: CODE_FIELDS });
  const discard = useFormDiscardConfirm(form, () => {
    problem.clear();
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
      problem.clear();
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
        problem.fail(error);
      }
    });

  return (
    <>
      <Button disabled={actions.pending} onClick={() => setIsOpen(true)}>{title}</Button>
      <ResourceModalFrame
        confirmLoading={actions.pending}
        errorAlert={problem.message}
        formId={FORM_ID}
        okText={title}
        onCancel={() => {
          if (!actions.pending) discard.onCancel();
        }}
        open={isOpen}
        size="compact"
        title={title}
      >
        <Typography.Paragraph>
          <Typography.Text strong style={{ fontSize: 20 }}>{money(item.netAmount, item.currency)}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{text("scheduleNote")}</Typography.Text>
        </Typography.Paragraph>
        <Form
          form={form}
          id={FORM_ID}
          layout="vertical"
          onFinish={(values) => void submit(values)}
          onKeyDown={preventEnterSubmit}
          scrollToFirstError
          validateTrigger="onBlur"
        >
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
      </ResourceModalFrame>
    </>
  );
};
