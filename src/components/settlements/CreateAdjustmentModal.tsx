/** Creates a linked correction using explicit positive amounts and a stable idempotency key. */
import { Alert, Col, Form, Input, Row } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { CommandError } from "@/components/ui/CommandError";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { UseSettlementActionsResult } from "@/hooks/settlements/useSettlementActions";
import { ApiHttpError } from "@/lib/httpError";
import type { SettlementAdjustmentPayload } from "@/types/settlements/settlement.dto";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { numberedLabel } from "@/utils/forms/relationLabels";

type AdjustmentLine = SettlementAdjustmentPayload["lines"][number];
type AdjustmentForm = { reason: string } & AdjustmentLine;

const FORM_ID = "settlement-adjustment-form";
const LINE_CLASSES = ["EARNING", "DEDUCTION", "REIMBURSEMENT"] as const;
const LINE_FIELDS = ["lineClass", "lineType", "description", "amount", "loadId", "tripId"] as const;
const FORM_FIELDS: readonly string[] = ["reason", ...LINE_FIELDS];
/** Backend báo lỗi theo dòng đầu tiên của danh sách, form chỉ có một dòng. */
const BACKEND_FIELDS = Object.fromEntries(LINE_FIELDS.map((field) => [`lines[0].${field}`, field]));

const isAdjustmentField = (name: unknown): name is keyof AdjustmentForm =>
  typeof name === "string" && FORM_FIELDS.includes(name);

interface CreateAdjustmentModalProps {
  actions: UseSettlementActionsResult;
  currency: string;
  onClose: () => void;
  onCreated: (id: string) => void;
  open: boolean;
}

export function CreateAdjustmentModal({ actions, currency, onClose, onCreated, open }: CreateAdjustmentModalProps) {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<AdjustmentForm>();
  const discard = useFormDiscardConfirm(form, onClose);
  // Keep the key and form on cancel/error so transport retries cannot create a second correction.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  if (!actions.canExecute("adjustments")) return null;

  const submit = ({ amount, description, lineClass, lineType, loadId, reason, tripId }: AdjustmentForm) =>
    void guard(async () => {
      const line: AdjustmentLine = {
        lineClass,
        lineType: lineType.trim(),
        description: description.trim(),
        amount,
        ...(loadId ? { loadId } : {}),
        ...(tripId ? { tripId } : {}),
      };
      try {
        const result = await actions.execute({
          action: "adjustments",
          payload: { idempotencyKey, reason: reason.trim(), lines: [line] },
        });
        if (!result) return;
        onClose();
        form.resetFields();
        setIdempotencyKey(crypto.randomUUID());
        onCreated(result.id);
      } catch (error) {
        // Lỗi chung hiện ở `CommandError` ngay trong hộp thoại, ở đây chỉ gắn lỗi vào từng ô.
        if (!(error instanceof ApiHttpError) || !error.errors) return;
        applyBackendFieldErrors(
          {
            setFields: (fields) =>
              form.setFields(fields.flatMap(({ name, errors }) => (isAdjustmentField(name) ? [{ name, errors }] : []))),
            scrollToField: (name, options) => {
              if (isAdjustmentField(name)) form.scrollToField(name, options);
            },
          },
          error.errors,
          BACKEND_FIELDS,
        );
      }
    });

  return (
    <ResourceModalFrame
      confirmLoading={actions.pending}
      destroyOnHidden={false}
      formId={FORM_ID}
      okText={t("settlements.workflow.adjustments")}
      onCancel={() => {
        if (!actions.pending) discard.onCancel();
      }}
      open={open}
      title={t("settlements.workflow.adjustments")}
      width={760}
    >
      <Form form={form} id={FORM_ID} layout="vertical" onFinish={submit} onKeyDown={preventEnterSubmit} scrollToFirstError validateTrigger="onBlur">
        <Alert
          message={t("settlements.workflow.correctionNotice")}
          showIcon
          style={{ marginBottom: 24 }}
          type="info"
        />
        <FormSection title={t("settlements.workflow.adjustmentLine")}>
          <Row gutter={[24, 0]}>
            <Col xs={24} sm={8}>
              <Form.Item
                name="lineClass"
                label={t("settlements.workflow.lineClass")}
                rules={[
                  { required: true },
                  allowedEnumRule(LINE_CLASSES, t("forms.enum.legacyValue")),
                ]}
              >
                <EnumSelect
                  options={LINE_CLASSES.map((value) => ({
                    value,
                    label: t(`settlements.workflow.lineClasses.${value}`),
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="lineType"
                label={t("settlements.workflow.lineType")}
                rules={[{ required: true, whitespace: true, max: 50 }]}
              >
                <Input maxLength={50} placeholder={t("settlements.workflow.lineTypePlaceholder")} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item
                name="amount"
                label={t("loads.financial.amount")}
                rules={[
                  { required: true },
                  {
                    validator: async (_, value?: string) => {
                      if (!value || Number(value) > 0) return;
                      throw new Error(t("settlements.workflow.positiveAmount"));
                    },
                  },
                ]}
              >
                <MoneyInput currency={currency} stringMode />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="description"
                label={t("settlements.workflow.description")}
                rules={[{ required: true, whitespace: true, max: 300 }]}
              >
                <Input.TextArea maxLength={300} rows={2} />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>

        <FormSection title={t("settlements.workflow.adjustmentContext")}>
          <Row gutter={[24, 0]}>
            <Col span={24}>
              <Form.Item
                name="reason"
                label={t("finance.reason")}
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    max: 300,
                    message: t("settlements.workflow.reasonRequired"),
                  },
                ]}
              >
                <Input.TextArea maxLength={300} rows={2} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="loadId" label={t("settlements.workflow.load")}>
                <EntityPicker
                  infiniteScroll
                  labelFormat={numberedLabel}
                  placeholder={t("settlements.workflow.selectLoad")}
                  resource="loads"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="tripId" label={t("settlements.workflow.trip")}>
                <EntityPicker
                  infiniteScroll
                  labelFormat={numberedLabel}
                  placeholder={t("settlements.workflow.selectTrip")}
                  resource="trips"
                />
              </Form.Item>
            </Col>
          </Row>
        </FormSection>
        <CommandError error={actions.error} />
      </Form>
    </ResourceModalFrame>
  );
}
