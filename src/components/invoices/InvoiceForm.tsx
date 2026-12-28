/**
 * Form hóa đơn nháp, dùng chung cho trang lập và trang sửa: khách, đơn đã giao, số tiền và cột tổng bên phải.
 * Không có ô trạng thái: phát hành và thu tiền là lệnh nghiệp vụ riêng (BUG-02).
 */
import { useOne } from "@refinedev/core";
import { Alert, Button, Card, Col, DatePicker, Descriptions, Flex, Form, Input, Row, Select, Typography } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EntityPicker } from "@/components/forms/EntityPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { InvoiceLoadsSection } from "@/components/invoices/InvoiceLoadsSection";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useInvoiceableLoads } from "@/hooks/invoices/useInvoiceableLoads";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import type { Customer } from "@/types/customers/customer.types";
import type { Load } from "@/types/loads/load.types";
import { calendarDateFieldProps, DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { NEW_INVOICE_STATUS, TAX_RATES, taxOf, taxRateOf, toInvoiceApi } from "@/utils/invoices/invoicePayload";
import { INVOICE_TYPES } from "@/utils/invoices/invoiceStatus";

type Values = Record<string, unknown>;

/** Mức trong bản vẽ; có thời hạn nên form nhắc kế toán kiểm tra lại. */
const REDUCED_RATE = 8;
/** Giá trị của ô thuế suất khi người dùng tự nhập tiền thuế. */
const CUSTOM_RATE = -1;
const TAX_BEHAVIORS = ["EXCLUSIVE", "INCLUSIVE", "EXEMPT"] as const;

const Third = ({ children }: { children: ReactNode }) => <Col md={8} xs={24}>{children}</Col>;

export const InvoiceForm = ({
  disabled,
  form,
  formId,
  initialValues,
  isEdit = false,
  onCancel,
  onFinish,
  onValuesChange,
  saveButtonProps,
}: EntityFormProps) => {
  const { t } = useTranslation();
  const { money } = useCustomerFormat();
  const text = (key: string, values?: Record<string, number | string>) => t(`invoices.form.${key}`, values);

  const customerId = Form.useWatch<string | undefined>("customerId", form);
  const loadId = Form.useWatch<string | undefined>("loadId", { form, preserve: true });
  const currency = Form.useWatch<string | undefined>("subtotalCurrency", form) ?? DEFAULT_CURRENCY;
  const rate = Form.useWatch<number | undefined>("taxRate", form) ?? CUSTOM_RATE;
  const total = toInvoiceApi({
    subtotalAmount: Form.useWatch("subtotalAmount", form),
    subtotalCurrency: currency,
    taxTotalAmount: Form.useWatch("taxTotalAmount", form),
  });

  const loads = useInvoiceableLoads({ customerId, invoiceId: initialValues?.id as string | undefined, loadId });
  const customer = useOne<Customer>({
    errorNotification: false,
    id: customerId ?? "",
    queryOptions: { enabled: Boolean(customerId), retry: false },
    resource: "customers",
  }).data?.data;
  const terms = customer?.id === customerId ? customer?.paymentTermsDays : null;

  /** Ô do form tự điền cũng phải báo ra ngoài như khi người dùng gõ, để trang sửa giữ được bản nháp. */
  const fill = (patch: Values) => {
    form.setFieldsValue(patch);
    onValuesChange?.(patch, form.getFieldsValue(true) as Values);
  };
  const fillTax = (nextRate = form.getFieldValue("taxRate") as number) => {
    if (nextRate === CUSTOM_RATE) return;
    const { subtotalAmount, subtotalCurrency } = form.getFieldsValue(true) as Values;
    if (subtotalAmount == null || subtotalAmount === "") {
      fill({ taxTotalAmount: undefined });
      return;
    }
    fill({ taxTotalAmount: taxOf(subtotalAmount, nextRate, String(subtotalCurrency || DEFAULT_CURRENCY)) });
  };
  const selectLoad = (load: Load | undefined) => {
    fill({
      loadId: load?.id ?? null,
      ...(load?.deliveryCostAmount
        ? { subtotalAmount: load.deliveryCostAmount, subtotalCurrency: load.deliveryCostCurrency || DEFAULT_CURRENCY }
        : {}),
    });
    fillTax();
  };
  const handleChange = (changed: Values, all: Values) => {
    onValuesChange?.(changed, all);
    // Đơn của khách khác thì không giữ lại.
    if ("customerId" in changed && loads.selected && loads.selected.customerId !== changed.customerId) fill({ loadId: null });
    if ("taxBehavior" in changed && changed.taxBehavior === "EXEMPT") fill({ taxRate: 0 });
    if ("taxTotalAmount" in changed) fill({ taxRate: CUSTOM_RATE });
    else fillTax();
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={{
        subtotalCurrency: DEFAULT_CURRENCY,
        taxBehavior: "EXCLUSIVE",
        taxRate: isEdit
          ? taxRateOf(initialValues?.subtotalAmount, initialValues?.taxTotalAmount, String(initialValues?.subtotalCurrency || DEFAULT_CURRENCY)) ?? CUSTOM_RATE
          : REDUCED_RATE,
        type: "CUSTOMER",
        ...initialValues,
      }}
      layout="vertical"
      onFinish={(values: Values) => onFinish?.({ ...toInvoiceApi(values), status: NEW_INVOICE_STATUS })}
      onKeyDown={preventEnterSubmit}
      onValuesChange={handleChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <Form.Item hidden name="loadId"><Input /></Form.Item>
      <Row gutter={[16, 16]}>
        <Col xl={17} xs={24}>
          <FormSection title={text("customerSection")}>
            <Row gutter={[16, 0]}>
              <Third>
                <Form.Item
                  label={t("invoices.info.customer")}
                  name="customerId"
                  rules={[{ message: text("customerRequired"), required: true }]}
                >
                  <EntityPicker placeholder={text("customerHint")} required resource="customers" />
                </Form.Item>
              </Third>
              <Third>
                <Form.Item
                  {...calendarDateFieldProps}
                  extra={
                    terms ? (
                      <Button
                        onClick={() => fill({ dueDate: `${dayjs().add(terms, "day").format("YYYY-MM-DD")}T00:00:00Z` })}
                        size="small"
                        style={{ paddingInline: 0 }}
                        type="link"
                      >
                        {text("useTerms", { count: terms })}
                      </Button>
                    ) : null
                  }
                  label={t("invoices.info.dueDate")}
                  name="dueDate"
                >
                  <DatePicker format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
                </Form.Item>
              </Third>
              <Third>
                <Form.Item
                  label={t("invoices.filterType")}
                  name="type"
                  rules={[
                    { message: text("typeRequired"), required: true },
                    allowedEnumRule(INVOICE_TYPES, t("forms.enum.legacyValue")),
                  ]}
                >
                  <EnumSelect options={INVOICE_TYPES.map((value) => ({ label: t(`invoices.types.${value}`), value }))} />
                </Form.Item>
              </Third>
            </Row>
          </FormSection>

          <InvoiceLoadsSection hasCustomer={Boolean(customerId)} loads={loads} onSelect={selectLoad} />

          <FormSection title={text("moneySection")}>
            <Row gutter={[16, 0]}>
              <Third>
                <Form.Item
                  label={text("currency")}
                  name="subtotalCurrency"
                  rules={[
                    { message: text("currencyRequired"), required: true },
                    allowedEnumRule(CURRENCY_OPTIONS.map((opt) => opt.value), t("forms.enum.legacyValue")),
                  ]}
                >
                  <EnumSelect options={CURRENCY_OPTIONS} />
                </Form.Item>
              </Third>
              <Third>
                <Form.Item
                  label={t("invoices.info.subtotal")}
                  name="subtotalAmount"
                  rules={[
                    { message: text("subtotalRequired"), required: true },
                    {
                      validator: async (_, value) => {
                        if (value == null || value === "") return;
                        if (Number(value) <= 0) throw new Error(text("subtotalPositive"));
                      },
                    },
                  ]}
                >
                  <MoneyInput currency={currency} min={-Number.MAX_SAFE_INTEGER} />
                </Form.Item>
              </Third>
              <Third>
                <Form.Item
                  label={text("taxBehavior")}
                  name="taxBehavior"
                  rules={[allowedEnumRule(TAX_BEHAVIORS, t("forms.enum.legacyValue"))]}
                >
                  <EnumSelect options={TAX_BEHAVIORS.map((value) => ({ label: t(`invoices.taxBehaviors.${value}`), value }))} />
                </Form.Item>
              </Third>
              <Third>
                <Form.Item extra={customer?.isVatExempt ? text("vatExempt") : null} label={text("taxRate")} name="taxRate">
                  <Select
                    options={[
                      ...TAX_RATES.map((value) => ({ label: `${value}%`, value: value as number })),
                      { label: text("taxRateCustom"), value: CUSTOM_RATE },
                    ]}
                  />
                </Form.Item>
              </Third>
              <Third>
                <Form.Item
                  dependencies={["subtotalAmount"]}
                  label={text("taxAmount")}
                  name="taxTotalAmount"
                  rules={[
                    { message: text("taxRequired"), required: true },
                    ({ getFieldValue }) => ({
                      validator: async (_, value) => {
                        if (value == null || value === "") return;
                        const subtotal = Number(getFieldValue("subtotalAmount") ?? 0);
                        if (subtotal + Number(value) < 0) throw new Error(text("totalNonNegative"));
                      },
                    }),
                  ]}
                >
                  <MoneyInput currency={currency} min={-Number.MAX_SAFE_INTEGER} />
                </Form.Item>
              </Third>
              <Col span={24}>
                <Form.Item label={t("invoices.info.notes")} name="notes">
                  <Input.TextArea autoSize={{ maxRows: 6, minRows: 2 }} placeholder={text("notesHint")} />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>
        </Col>

        <Col xl={7} xs={24}>
          <Card className="form-aside" title={text("summary")}>
            <Flex gap={16} vertical>
              <Descriptions
                className="money-summary"
                column={1}
                items={[
                  { children: loads.selected?.number ?? text("summaryNoLoad"), key: "load", label: text("summaryLoad") },
                  { children: money(total.subtotalAmount, currency), key: "subtotal", label: t("invoices.info.subtotal") },
                  {
                    children: money(total.taxTotalAmount, currency),
                    key: "tax",
                    label: rate === CUSTOM_RATE ? text("summaryTax") : text("summaryTaxRate", { rate }),
                  },
                ]}
                size="small"
              />
              <Flex align="baseline" gap={8} justify="space-between" wrap>
                <Typography.Text strong>{text("summaryTotal")}</Typography.Text>
                <Typography.Text className="tabular-nums" data-testid="invoice-total" strong style={{ fontSize: 20 }}>
                  {money(total.totalAmount, currency)}
                </Typography.Text>
              </Flex>
              <Flex gap={8} vertical>
                <Button block type="primary" {...saveButtonProps} htmlType="submit" onClick={undefined}>
                  {isEdit ? t("actions.save") : text("saveDraft")}
                </Button>
                <Button block onClick={onCancel}>{t("actions.cancel")}</Button>
              </Flex>
              <Typography.Text type="secondary">{text("manualNote")}</Typography.Text>
              {rate === REDUCED_RATE ? <Alert message={text("rateNote")} showIcon type="warning" /> : null}
            </Flex>
          </Card>
        </Col>
      </Row>
    </Form>
  );
};
