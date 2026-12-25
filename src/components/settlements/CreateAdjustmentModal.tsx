/** Creates a linked correction using explicit positive amounts and a stable idempotency key. */
import { Alert, Button, Col, Form, Input, Row, Select } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import type { UseSettlementActionsResult } from "@/hooks/settlements/useSettlementActions";
import { ApiHttpError } from "@/lib/httpError";
import type { SettlementAdjustmentPayload } from "@/types/settlements/settlement.dto";
import { applyBackendFieldErrors } from "@/utils/forms/backendFieldErrors";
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
  onCreated: (id: string) => void;
}

export function CreateAdjustmentModal({ actions, currency, onCreated }: CreateAdjustmentModalProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<AdjustmentForm>();
  // Keep the key and form on cancel/error so transport retries cannot create a second correction.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  if (!actions.canExecute("adjustments")) return null;

  const submit = async ({ amount, description, lineClass, lineType, loadId, reason, tripId }: AdjustmentForm) => {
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
      setOpen(false);
      form.resetFields();
      setIdempotencyKey(crypto.randomUUID());
      onCreated(result.id);
    } catch (error) {
      // Domain failures stay in SettlementActions; only field errors are shown here.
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
  };

  return (
    <>
      <Button disabled={actions.pending} onClick={() => setOpen(true)}>
        {t("settlements.workflow.adjustments")}
      </Button>
      <ResourceModalFrame
        confirmLoading={actions.pending}
        destroyOnHidden={false}
        formId={FORM_ID}
        okText={t("settlements.workflow.adjustments")}
        onCancel={() => {
          if (!actions.pending) setOpen(false);
        }}
        open={open}
        title={t("settlements.workflow.adjustments")}
        width={760}
      >
        <Form form={form} id={FORM_ID} layout="vertical" onFinish={submit} scrollToFirstError validateTrigger="onBlur">
          <Alert
            message={t("settlements.workflow.correctionNotice")}
            showIcon
            style={{ marginBottom: 24 }}
            type="info"
          />
          <FormSection title={t("settlements.workflow.adjustmentLine")}>
            <Row gutter={[24, 0]}>
              <Col xs={24} sm={8}>
                <Form.Item name="lineClass" label={t("settlements.workflow.lineClass")} rules={[{ required: true }]}>
                  <Select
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
        </Form>
      </ResourceModalFrame>
    </>
  );
}
