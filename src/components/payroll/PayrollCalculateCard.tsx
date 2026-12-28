/** Lập bảng lương của một kỳ đang mở từ các quyết toán đã khóa. */
import { Alert, Button, Card, Col, DatePicker, Flex, Form, Modal, Row, Select, Typography } from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import Decimal from "decimal.js";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { PayPeriodCreateButton } from "@/components/crud/PayPeriodCreateButton";
import { PayrollSettlementPicker } from "@/components/payroll/PayrollSettlementPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { PayrollActionsResult } from "@/hooks/payroll/usePayrollActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { usePayPeriods } from "@/hooks/settlements/settlement.query";
import type { CalculatePayrollPayload } from "@/types/payroll/payroll.dto";
import type { DriverSettlementView, PayPeriodView } from "@/types/settlements/settlement.dto";
import { DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { isStatus } from "@/utils/status/statusMatch";

interface CalculateForm {
  currency: string;
  effectiveDate: Dayjs;
  payPeriodId: string;
  settlementIds: DriverSettlementView[];
}

/** Mức thuế và bảo hiểm thường tính theo ngày trả lương; kỳ chưa có ngày trả thì theo ngày cuối kỳ. */
const defaultDate = ({ endDate, paymentDate }: PayPeriodView) => dayjs(paymentDate ?? endDate);

interface PayrollCalculateCardProps {
  actions: PayrollActionsResult;
  /** Kỳ chọn sẵn khi đi từ một quyết toán đã khóa. */
  initialPeriodId?: string;
  onCreated: (payrollId: string) => void;
}

export const PayrollCalculateCard = ({ actions, initialPeriodId, onCreated }: PayrollCalculateCardProps) => {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const { money, periodText } = usePayrollText();
  const { isError, isLoading, payPeriods, refetch } = usePayPeriods();
  const [form] = Form.useForm<CalculateForm>();
  const chosenPeriodId = Form.useWatch("payPeriodId", form);
  const currency = Form.useWatch("currency", form) ?? DEFAULT_CURRENCY;
  const selected = Form.useWatch("settlementIds", form) ?? [];
  const [payload, setPayload] = useState<CalculatePayrollPayload>();
  // Giữ nguyên khóa khi gửi lại sau lỗi, để backend không lập hai bảng lương.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const problem = useSubmitError(form);
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.form.${key}`, values);

  const openPeriods = payPeriods.filter(({ status }) => isStatus(status, "OPEN"));
  const initialPeriod = openPeriods.find(({ id }) => id === initialPeriodId);
  const period = openPeriods.find(({ id }) => id === chosenPeriodId);
  const total = money(selected.reduce((sum, { settlementNet }) => sum.plus(settlementNet), new Decimal(0)), currency);

  const calculate = () =>
    guard(async () => {
      if (!payload) return;
      problem.clear();
      try {
        const run = await actions.execute({ action: "calculate", payload });
        if (!run) return;
        setPayload(undefined);
        setIdempotencyKey(crypto.randomUUID());
        onCreated(run.id);
      } catch (error) {
        // Lỗi thuộc về một ô thì đóng hộp hỏi lại để thấy ô đó ở form phía sau.
        if (problem.fail(error)) setPayload(undefined);
      }
    });

  return (
    <Card loading={isLoading} title={text("title")}>
      {isError ? (
        <Alert
          action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
          message={text("periodFailed")}
          showIcon
          type="error"
        />
      ) : (
        <Form<CalculateForm>
          disabled={actions.pending}
          form={form}
          initialValues={{
            currency: DEFAULT_CURRENCY,
            ...(initialPeriod ? { effectiveDate: defaultDate(initialPeriod), payPeriodId: initialPeriod.id } : {}),
          }}
          layout="vertical"
          onFinish={(values) =>
            setPayload({
              currency: values.currency,
              effectiveDate: values.effectiveDate.format("YYYY-MM-DD"),
              idempotencyKey,
              payPeriodId: values.payPeriodId,
              settlementIds: values.settlementIds.map(({ id }) => id),
            })}
          onKeyDown={preventEnterSubmit}
          onValuesChange={(changed: Partial<CalculateForm>) => {
            // Quyết toán đã chọn chỉ đúng với một kỳ và một loại tiền.
            if (changed.payPeriodId || changed.currency) form.setFieldValue("settlementIds", []);
            const next = openPeriods.find(({ id }) => id === changed.payPeriodId);
            if (next) form.setFieldValue("effectiveDate", defaultDate(next));
          }}
          scrollToFirstError={{ block: "center" }}
          validateTrigger="onBlur"
        >
          <Typography.Paragraph type="secondary">{text("text")}</Typography.Paragraph>
          {openPeriods.length === 0 ? (
            <Alert
              action={
                <PayPeriodCreateButton
                  onCreated={(created) => form.setFieldsValue({ effectiveDate: defaultDate(created), payPeriodId: created.id, settlementIds: [] })}
                  size="small"
                  type="primary"
                />
              }
              message={text("noPeriod")}
              showIcon
              style={{ marginBottom: 16 }}
              type="warning"
            />
          ) : null}
          <Row gutter={[16, 0]}>
            <Col md={10} xs={24}>
              <Form.Item label={text("period")} name="payPeriodId" rules={[{ message: text("periodRequired"), required: true }]}>
                <Select
                  notFoundContent={text("noPeriod")}
                  options={openPeriods.map((option) => ({ label: periodText(option), value: option.id }))}
                  placeholder={text("periodHint")}
                />
              </Form.Item>
            </Col>
            <Col md={8} xs={24}>
              <Form.Item label={text("date")} name="effectiveDate" rules={[{ message: text("dateRequired"), required: true }]}>
                <DatePicker allowClear={false} format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col md={6} xs={24}>
              <Form.Item
                label={text("currency")}
                name="currency"
                rules={[
                  { message: text("currencyRequired"), required: true },
                  allowedEnumRule(CURRENCY_OPTIONS.map((opt) => opt.value), t("forms.enum.legacyValue")),
                ]}
              >
                <EnumSelect options={CURRENCY_OPTIONS} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            extra={text("reserved")}
            label={text("settlements")}
            name="settlementIds"
            rules={[{ message: text("settlementsRequired"), min: 1, required: true, type: "array" }]}
          >
            <PayrollSettlementPicker currency={currency} key={`${chosenPeriodId}-${currency}`} payPeriodId={chosenPeriodId ?? ""} />
          </Form.Item>
          <Flex justify="flex-end">
            <Button htmlType="submit" type="primary">{text("submit")}</Button>
          </Flex>
        </Form>
      )}
      <Modal
        cancelButtonProps={{ disabled: actions.pending }}
        cancelText={t("actions.cancel")}
        closable={!actions.pending}
        confirmLoading={actions.pending}
        keyboard={!actions.pending}
        maskClosable={!actions.pending}
        okText={text("submit")}
        onCancel={() => {
          problem.clear();
          setPayload(undefined);
        }}
        onOk={() => void calculate()}
        open={Boolean(payload)}
        title={text("submit")}
      >
        {problem.message ? <Alert message={problem.message} showIcon style={{ marginBottom: 16 }} type="error" /> : null}
        <p>{text("confirm", { amount: total, count: selected.length, period: period ? periodText(period) : "" })}</p>
      </Modal>
    </Card>
  );
};
