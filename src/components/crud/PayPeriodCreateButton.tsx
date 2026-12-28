/** Nút "Mở kỳ lương" kèm hộp nhập. Chỉ hiện với người tính được quyết toán; chưa có kỳ thì quyết toán và lương đều đứng. */
import { CanAccess } from "@refinedev/core";
import { App, Button, Col, DatePicker, Form, Input, Row, type ButtonProps } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useCreatePayPeriod, usePayPeriods } from "@/hooks/settlements/settlement.query";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { CreatePayPeriodPayload, PayPeriodView } from "@/types/settlements/settlement.dto";
import { DATE_DISPLAY_FORMAT, localDateFieldProps } from "@/utils/forms/dateField";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { findOverlap, nextPayPeriod, payPeriodFrom } from "@/utils/settlements/payPeriod";

const FORM_ID = "pay-period-form";
const CODE_MAX = 50;
const CODE_FIELDS = { INVALID_PAY_PERIOD: "endDate", PAY_PERIOD_EXISTS: "periodCode" } as const;

interface PayPeriodFormProps {
  onClose: () => void;
  onCreated?: (period: PayPeriodView) => void;
  periods: readonly PayPeriodView[];
}

const PayPeriodModal = ({ onClose, onCreated, periods }: PayPeriodFormProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const guard = useSubmitGuard();
  const { periodText } = useSettlementText();
  const { createPayPeriod, isCreating } = useCreatePayPeriod();
  const [form] = Form.useForm<CreatePayPeriodPayload>();
  const discard = useFormDiscardConfirm(form, onClose);
  const problem = useSubmitError(form, { codeFields: CODE_FIELDS });
  const [initialValues] = useState(() => nextPayPeriod(periods));
  const text = (key: string, values?: Record<string, unknown>) => t(`driverSettlements.payPeriod.${key}`, values);

  const refuseOverlap = (startDate: string, endDate: string) => {
    const other = findOverlap({ endDate, startDate }, periods);
    if (other) throw new Error(text("overlap", { period: periodText(other) }));
  };

  const submit = (values: CreatePayPeriodPayload) =>
    guard(async () => {
      problem.clear();
      try {
        const period = await createPayPeriod({ ...values, paymentDate: values.paymentDate || null, periodCode: values.periodCode.trim() });
        void message.success(text("done", { period: periodText(period) }));
        onCreated?.(period);
        onClose();
      } catch (error) {
        problem.fail(error);
      }
    });

  return (
    <ResourceModalFrame
      confirmLoading={isCreating}
      errorAlert={problem.message}
      formId={FORM_ID}
      okText={text("submit")}
      onCancel={discard.onCancel}
      open
      size="compact"
      subtitle={text("text")}
      title={text("submit")}
    >
      <Form
        form={form}
        id={FORM_ID}
        initialValues={initialValues}
        layout="vertical"
        onFinish={(values) => void submit(values)}
        onKeyDown={preventEnterSubmit}
        onValuesChange={({ startDate }: Partial<CreatePayPeriodPayload>) => {
          if (!startDate) return;
          // Ô nào người dùng đã tự nhập thì giữ nguyên.
          const { endDate, periodCode } = payPeriodFrom(startDate, periods);
          if (!form.isFieldTouched("endDate")) form.setFieldValue("endDate", endDate);
          if (!form.isFieldTouched("periodCode")) form.setFieldValue("periodCode", periodCode);
        }}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Row gutter={[16, 0]}>
          <Col sm={12} xs={24}>
            <Form.Item
              {...localDateFieldProps}
              label={text("startDate")}
              name="startDate"
              rules={[
                { message: text("startRequired"), required: true },
                { validator: async (_, value?: string) => { if (value) refuseOverlap(value, value); } },
              ]}
            >
              <DatePicker allowClear={false} format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col sm={12} xs={24}>
            <Form.Item
              {...localDateFieldProps}
              dependencies={["startDate"]}
              label={text("endDate")}
              name="endDate"
              rules={[
                { message: text("endRequired"), required: true },
                ({ getFieldValue }) => ({
                  validator: async (_, value?: string) => {
                    const from = getFieldValue("startDate") as string | undefined;
                    if (!value || !from) return;
                    if (value < from) throw new Error(text("endBeforeStart"));
                    // Ngày đầu đã nằm trong kỳ khác thì lỗi hiện ở ô ngày đầu.
                    if (!findOverlap({ endDate: from, startDate: from }, periods)) refuseOverlap(from, value);
                  },
                }),
              ]}
            >
              <DatePicker allowClear={false} format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col sm={12} xs={24}>
            <Form.Item
              label={text("code")}
              name="periodCode"
              rules={[{ message: text("codeRequired"), required: true, whitespace: true }]}
            >
              <Input maxLength={CODE_MAX} placeholder={text("codeHint")} />
            </Form.Item>
          </Col>
          <Col sm={12} xs={24}>
            <Form.Item {...localDateFieldProps} label={text("paymentDate")} name="paymentDate">
              <DatePicker format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </ResourceModalFrame>
  );
};

interface PayPeriodCreateButtonProps extends Pick<ButtonProps, "size" | "type"> {
  onCreated?: (period: PayPeriodView) => void;
}

export const PayPeriodCreateButton = ({ onCreated, ...button }: PayPeriodCreateButtonProps) => {
  const { t } = useTranslation();
  const { isError, isLoading, payPeriods } = usePayPeriods();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <CanAccess action="SETTLEMENT_CALCULATE" resource="settlements">
      {/* Chưa đọc được các kỳ đã có thì không dò được chồng ngày, nên chưa cho mở kỳ mới. */}
      <Button {...button} disabled={isError} loading={isLoading} onClick={() => setIsOpen(true)}>
        {t("driverSettlements.payPeriod.submit")}
      </Button>
      {isOpen ? <PayPeriodModal onClose={() => setIsOpen(false)} onCreated={onCreated} periods={payPeriods} /> : null}
    </CanAccess>
  );
};
