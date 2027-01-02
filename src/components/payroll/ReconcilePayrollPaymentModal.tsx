/** Ghi kết quả một lần chi trả theo đúng sao kê ngân hàng; app không cho tự đánh dấu đã trả. */
import { Alert, Button, Col, DatePicker, Form, Input, Row } from "antd";
import type { Dayjs } from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { CURRENCY_OPTIONS } from "@/constants/currency";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { PayrollPaymentActionsResult } from "@/hooks/payroll/usePayrollPaymentActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollReconciliationCase, ReconcileBankPayload } from "@/types/payroll/payroll.dto";
import { DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { allowedEnumRule } from "@/utils/forms/enumRule";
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
const OUTCOMES = ["SUCCEEDED", "FAILED"] as const;
const FORM_ID = "payroll-reconcile-form";
/** Backend so kết quả với lần chi trả và chỉ trả về mã lỗi, không nói ô nào. */
const CODE_FIELDS = {
  BANK_COUNTERPARTY_MISMATCH: "counterpartyReference",
  BANK_TRANSACTION_ALREADY_CLAIMED: "transactionReference",
  PAYMENT_AMOUNT_MISMATCH: "amount",
  PAYMENT_CURRENCY_MISMATCH: "currency",
} as const;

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
  const problem = useSubmitError(form, { codeFields: CODE_FIELDS });
  const currency = Form.useWatch("currency", form) ?? evidenceCase.currency;
  const discard = useFormDiscardConfirm(form, () => {
    problem.clear();
    form.resetFields();
    setIsOpen(false);
  });
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  if (!actions.canReconcile) return null;
  const text = (key: string) => t(`payrollRuns.cases.${key}`);

  const submit = (values: EvidenceForm) =>
    guard(async () => {
      problem.clear();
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
        problem.fail(error);
      }
    });

  return (
    <>
      <Button disabled={actions.pending} onClick={() => setIsOpen(true)} size="small">{text("record")}</Button>
      <ResourceModalFrame
        confirmLoading={actions.pending}
        errorAlert={problem.message}
        formId={FORM_ID}
        okText={text("record")}
        onCancel={() => {
          if (!actions.pending) discard.onCancel();
        }}
        open={isOpen}
        title={text("record")}
      >
        <Alert description={text("recordText")} message={money(evidenceCase.amount, evidenceCase.currency)} showIcon style={{ marginBottom: 16 }} type="info" />
        <Form
          form={form}
          id={FORM_ID}
          initialValues={{ currency: evidenceCase.currency }}
          layout="vertical"
          onFinish={(values) => void submit(values)}
          onKeyDown={preventEnterSubmit}
          scrollToFirstError
          validateTrigger="onBlur"
        >
          <Row gutter={[16, 0]}>
            <Col sm={12} xs={24}>
              <Form.Item
                label={text("outcome")}
                name="outcome"
                rules={[{ required: true }, allowedEnumRule(OUTCOMES, t("forms.enum.legacyValue"))]}
              >
                <EnumSelect options={OUTCOMES.map((value) => ({ label: t(`payrollRuns.pay.states.${value}`), value }))} />
              </Form.Item>
            </Col>
            <Col sm={12} xs={24}>
              <Form.Item label={text("occurredAt")} name="occurredAt" rules={[{ required: true }]}>
                <DatePicker format={DATE_TIME_DISPLAY_FORMAT} showTime={{ format: "HH:mm" }} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col sm={12} xs={24}>
              <Form.Item
                label={text("amount")}
                name="amount"
                rules={[{ required: true }, numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 })]}
              >
                <MoneyInput currency={currency} stringMode />
              </Form.Item>
            </Col>
            <Col sm={12} xs={24}>
              <Form.Item
                label={text("currency")}
                name="currency"
                rules={[
                  { required: true },
                  allowedEnumRule(CURRENCY_OPTIONS.map((option) => option.value), t("forms.enum.legacyValue")),
                ]}
              >
                <EnumSelect options={CURRENCY_OPTIONS} />
              </Form.Item>
            </Col>
            {TEXT_FIELDS.map((field) => (
              <Col key={field.name} sm={field.name === "reason" ? 24 : 12} xs={24}>
                <Form.Item
                  label={text("label" in field ? field.label : field.name)}
                  name={field.name}
                  rules={[{ max: field.max, required: true, whitespace: true }]}
                >
                  {field.name === "counterpartyReference" ? (
                    <Input.Password autoComplete="off" maxLength={field.max} />
                  ) : field.name === "reason" ? (
                    <Input.TextArea maxLength={field.max} rows={2} />
                  ) : (
                    <Input maxLength={field.max} />
                  )}
                </Form.Item>
              </Col>
            ))}
          </Row>
        </Form>
      </ResourceModalFrame>
    </>
  );
};
