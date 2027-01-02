/** Ghi kết quả một lần chi trả theo đúng sao kê ngân hàng; app không cho tự đánh dấu đã trả. */
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal } from "antd";
import type { Dayjs } from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";

import { CommandError } from "@/components/ui/CommandError";
import { CURRENCY_OPTIONS } from "@/constants/currency";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { PayrollPaymentActionsResult } from "@/hooks/payroll/usePayrollPaymentActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { ApiHttpError } from "@/lib/httpError";
import type { PayrollReconciliationCase, ReconcileBankPayload } from "@/types/payroll/payroll.dto";
import { DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { numberRangeRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

type EvidenceForm = Omit<ReconcileBankPayload, "caseEventId" | "idempotencyKey" | "occurredAt"> & { occurredAt: Dayjs };

const TEXT_FIELDS = [
  { max: 100, name: "bankSource" },
  { max: 200, name: "transactionReference" },
  { max: 200, name: "counterpartyReference" },
  { max: 500, name: "evidenceReference" },
  { label: "note", max: 500, name: "reason" },
] as const;
const FIELDS: readonly string[] = [...TEXT_FIELDS.map(({ name }) => name), "amount", "currency", "outcome", "occurredAt"];
const isFormField = (name: unknown): name is keyof EvidenceForm => typeof name === "string" && FIELDS.includes(name);

interface ReconcilePayrollPaymentModalProps {
  actions: PayrollPaymentActionsResult;
  evidenceCase: PayrollReconciliationCase;
}

export const ReconcilePayrollPaymentModal = ({ actions, evidenceCase }: ReconcilePayrollPaymentModalProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const { money } = usePayrollText();
  const [form] = Form.useForm<EvidenceForm>();
  const [isOpen, setIsOpen] = useState(false);
  const discard = useFormDiscardConfirm(form, () => {
    form.resetFields();
    setIsOpen(false);
  });
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  if (!actions.canReconcile) return null;
  const text = (key: string) => t(`payrollRuns.cases.${key}`);

  const submit = (values: EvidenceForm) =>
    guard(async () => {
      try {
        const payment = await actions.execute({
          action: "reconcile",
          paymentId: evidenceCase.paymentId,
          payload: {
            amount: values.amount,
            bankSource: values.bankSource.trim(),
            caseEventId: evidenceCase.caseEventId,
            counterpartyReference: values.counterpartyReference.trim(),
            currency: values.currency,
            evidenceReference: values.evidenceReference.trim(),
            idempotencyKey,
            occurredAt: values.occurredAt.toISOString(),
            outcome: values.outcome,
            reason: values.reason.trim(),
            transactionReference: values.transactionReference.trim(),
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
      <Button disabled={actions.pending} onClick={() => setIsOpen(true)} size="small">{text("record")}</Button>
      <Modal
        cancelButtonProps={{ disabled: actions.pending }}
        cancelText={t("actions.cancel")}
        closable={!actions.pending}
        confirmLoading={actions.pending}
        keyboard={!actions.pending}
        maskClosable={!actions.pending}
        okText={text("record")}
        onCancel={discard.onCancel}
        onOk={form.submit}
        open={isOpen}
        title={text("record")}
      >
        <Alert description={text("recordText")} message={money(evidenceCase.amount, evidenceCase.currency)} showIcon style={{ marginBottom: 16 }} type="info" />
        <CommandError error={actions.error} />
        <Form form={form} initialValues={{ currency: evidenceCase.currency }} layout="vertical" onFinish={(values) => void submit(values)} onKeyDown={preventEnterSubmit}>
          <Form.Item
            label={text("outcome")}
            name="outcome"
            rules={[
              { required: true },
              allowedEnumRule(["SUCCEEDED", "FAILED"], t("forms.enum.legacyValue")),
            ]}
          >
            <EnumSelect options={(["SUCCEEDED", "FAILED"] as const).map((value) => ({ label: t(`payrollRuns.pay.states.${value}`), value }))} />
          </Form.Item>
          <Form.Item
            label={text("amount")}
            name="amount"
            rules={[
              { required: true },
              numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 }),
            ]}
          >
            <InputNumber changeOnBlur={false} stringMode style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item
            label={text("currency")}
            name="currency"
            rules={[
              { required: true },
              allowedEnumRule(CURRENCY_OPTIONS.map((opt) => opt.value), t("forms.enum.legacyValue")),
            ]}
          >
            <EnumSelect options={CURRENCY_OPTIONS} />
          </Form.Item>
          <Form.Item label={text("occurredAt")} name="occurredAt" rules={[{ required: true }]}>
            <DatePicker format={`${DATE_DISPLAY_FORMAT} HH:mm`} showTime={{ format: "HH:mm" }} style={{ width: "100%" }} />
          </Form.Item>
          {TEXT_FIELDS.map((field) => (
            <Form.Item
              key={field.name}
              label={text("label" in field ? field.label : field.name)}
              name={field.name}
              rules={[{ max: field.max, required: true, whitespace: true }]}
            >
              {field.name === "counterpartyReference" ? <Input.Password autoComplete="off" /> : <Input />}
            </Form.Item>
          ))}
        </Form>
      </Modal>
    </>
  );
};
