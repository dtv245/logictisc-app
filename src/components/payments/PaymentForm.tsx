/** Form ghi phiếu thu: chọn hóa đơn, nhập tiền khách trả, bên phải là số còn phải thu. */
import { useNotification, useWarnAboutChange } from "@refinedev/core";
import { Alert, Button, Card, Col, Descriptions, Flex, Form, Input, Row, Skeleton, Typography } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import type { PaymentCreateValues } from "@/api/payments/paymentCommands";
import { AddressFields } from "@/components/forms/AddressFields";
import { EntityPicker } from "@/components/forms/EntityPicker";
import { FormSection } from "@/components/forms/FormSection";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { DEFAULT_CURRENCY } from "@/constants/currency";
import { routes } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useSubmitError } from "@/hooks/forms/useSubmitError";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useDiscardConfirm } from "@/hooks/ui/useDiscardConfirm";
import { usePayableInvoice, type PayableInvoice } from "@/hooks/payments/usePayableInvoice";
import { usePaymentCommand } from "@/hooks/payments/usePaymentCommand";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { allowUnsavedNavigation } from "@/utils/forms/unsavedGuardBypass";
import { invoiceStatusLabel, isInvoiceCollectible } from "@/utils/invoices/invoiceStatus";
import { billingAddressText, customerBillingAddress, isBillingAddressComplete } from "@/utils/payments/billingAddress";

const AMOUNT = "amountAmount";
const NO_INVOICE = "—";

const PayableSummary = ({ amount, payable }: { amount: number; payable: PayableInvoice }) => {
  const { t } = useTranslation();
  const { date, money } = useCustomerFormat();
  const { collected, error, invoice, isLoading, pending, refetch, remaining } = payable;
  if (isLoading) return <Skeleton active paragraph={{ rows: 4 }} title={false} />;
  if (error) {
    return (
      <Alert
        action={<Button onClick={refetch} size="small">{t("actions.retry")}</Button>}
        message={apiErrorText(error, t, t("queryError.title"))}
        showIcon
        type="warning"
      />
    );
  }
  if (!invoice) return <Typography.Text type="secondary">{t("payments.form.chooseFirst")}</Typography.Text>;

  const currency = invoice.totalCurrency || DEFAULT_CURRENCY;
  const rows: [string, string][] = [
    ["info.customer", invoice.customerName?.trim() || NO_INVOICE],
    ["form.dueDate", invoice.dueDate ? date(invoice.dueDate) : t("invoices.noDueDate")],
    ["form.total", invoice.totalAmount == null ? NO_INVOICE : money(invoice.totalAmount, currency)],
    ...(remaining === undefined
      ? []
      : ([
          ["form.collected", money(collected, currency)],
          ["form.pending", money(pending, currency)],
          ["form.remaining", money(remaining, currency)],
        ] as [string, string][])),
  ];
  return (
    <>
      <Descriptions
        className="money-summary"
        column={1}
        items={rows.map(([key, children]) => ({ children, key, label: t(`payments.${key}`) }))}
        size="small"
      />
      {remaining === undefined ? null : (
        <Flex align="baseline" gap={8} justify="space-between" wrap>
          <Typography.Text strong>{t("payments.form.after")}</Typography.Text>
          <Typography.Text className="tabular-nums" data-testid="payment-left" strong style={{ fontSize: 20 }}>
            {money(Math.max(0, remaining - amount), currency)}
          </Typography.Text>
        </Flex>
      )}
    </>
  );
};

export const PaymentForm = ({ initialInvoiceId }: { initialInvoiceId?: string }) => {
  const { t } = useTranslation();
  const { money } = useCustomerFormat();
  const navigate = useNavigate();
  const guard = useSubmitGuard();
  const { setWarnWhen } = useWarnAboutChange();
  const discard = useDiscardConfirm(() => navigate(routes.resources.payments.list));
  const { open: notify } = useNotification();
  const [form] = Form.useForm();
  const problem = useSubmitError(form);
  const { isFrozen, isSaving, run } = usePaymentCommand();
  const text = (key: string, values?: Record<string, string>) => t(`payments.form.${key}`, values);

  const values = (Form.useWatch([], { form, preserve: true }) ?? {}) as Partial<PaymentCreateValues>;
  const payable = usePayableInvoice(values.invoiceId ?? initialInvoiceId);
  const { customer, invoice, isCustomerSettled, remaining } = payable;
  const currency = invoice?.totalCurrency || DEFAULT_CURRENCY;

  // Điền sẵn số còn thu và địa chỉ của khách; đổi hóa đơn thì điền lại.
  useEffect(() => {
    if (remaining !== undefined && !form.isFieldTouched(AMOUNT)) form.setFieldValue(AMOUNT, remaining || undefined);
  }, [form, invoice?.id, remaining]);
  useEffect(() => {
    if (customer) form.setFieldsValue(customerBillingAddress(customer));
  }, [customer, form]);

  const [isAddressOpened, setIsAddressOpened] = useState(false);
  const isAddressKnown = Boolean(customer && isBillingAddressComplete(customerBillingAddress(customer)));
  const isAddressOpen = isAddressOpened || (isCustomerSettled && !isAddressKnown);

  const save = (formValues: PaymentCreateValues) =>
    guard(async () => {
      problem.clear();
      const saved = await run(
        (commands) => (commands.hasCreateIntent() ? commands.retryCreate() : commands.create({ ...formValues, amountCurrency: currency })),
        {
          onError: (failure) => {
            if (Object.keys(failure.errors ?? {}).some((field) => field.startsWith("billingAddress"))) setIsAddressOpened(true);
            problem.fail(failure);
          },
        },
      );
      if (!saved) return;
      setWarnWhen(false);
      allowUnsavedNavigation();
      notify?.({ message: text("saved"), type: "success" });
      navigate(`${routes.resources.payments.list}?view=${encodeURIComponent(saved.id)}`);
    });

  const blocked = invoice && !isInvoiceCollectible(invoice);
  return (
    <Form
      disabled={isSaving || isFrozen}
      form={form}
      initialValues={{ invoiceId: initialInvoiceId }}
      layout="vertical"
      onFinish={(formValues: PaymentCreateValues) => void save(formValues)}
      onKeyDown={preventEnterSubmit}
      onFinishFailed={({ errorFields }) => {
        if (errorFields.some(({ name }) => String(name[0]).startsWith("billingAddress"))) setIsAddressOpened(true);
      }}
      onValuesChange={(changed: Partial<PaymentCreateValues>) => {
        setWarnWhen(true);
        if ("invoiceId" in changed) form.resetFields([AMOUNT]);
      }}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <Row gutter={[16, 16]}>
        <Col xl={17} xs={24}>
          <FormSection title={text("invoiceSection")}>
            <Row gutter={[16, 0]}>
              <Col md={12} xs={24}>
                <Form.Item label={text("invoice")} name="invoiceId" rules={[{ message: text("invoiceRequired"), required: true }]}>
                  <EntityPicker
                    infiniteScroll
                    labelFormat={({ customerName, number }) =>
                      t("payments.invoiceOption", { customer: String(customerName ?? NO_INVOICE), number: String(number ?? "") })}
                    placeholder={text("invoiceHint")}
                    required
                    resource="invoices"
                  />
                </Form.Item>
              </Col>
              <Col md={12} xs={24}>
                <Form.Item
                  label={text("amount")}
                  name={AMOUNT}
                  rules={[
                    { message: text("amountRequired"), required: true },
                    {
                      validator: async (_, value) => {
                        if (value == null) return;
                        if (Number(value) <= 0) throw new Error(text("amountRequired"));
                        if (remaining !== undefined && Number(value) > remaining) {
                          throw new Error(text("amountTooHigh", { amount: money(remaining, currency) }));
                        }
                      },
                    },
                  ]}
                >
                  <MoneyInput currency={currency} />
                </Form.Item>
              </Col>
              {blocked ? (
                <Col span={24} style={{ marginBottom: 24 }}>
                  <Alert
                    message={text("notCollectible", { number: String(invoice.number), status: invoiceStatusLabel(invoice.status, t) })}
                    showIcon
                    type="warning"
                  />
                </Col>
              ) : null}
              <Col md={12} xs={24}>
                <Form.Item label={text("reference")} name="referenceNumber">
                  <Input placeholder={text("referenceHint")} />
                </Form.Item>
              </Col>
              <Col md={12} xs={24}>
                <Form.Item label={text("description")} name="description">
                  <Input placeholder={text("descriptionHint")} />
                </Form.Item>
              </Col>
            </Row>
          </FormSection>

          {invoice ? (
            <FormSection
              description={isAddressOpen && !isAddressKnown ? text("addressMissing") : null}
              extra={isAddressOpen ? null : <Button onClick={() => setIsAddressOpened(true)} size="small">{text("addressEdit")}</Button>}
              title={text("address")}
            >
              {isAddressOpen ? null : <Typography.Text>{text("addressReady", { address: billingAddressText(values) })}</Typography.Text>}
              <div hidden={!isAddressOpen}>
                <AddressFields includeCoordinates={false} prefix="billingAddress" />
              </div>
            </FormSection>
          ) : null}
        </Col>

        <Col xl={7} xs={24}>
          <Card className="form-aside" title={invoice ? text("summary", { number: String(invoice.number) }) : text("summaryEmpty")}>
            <Flex gap={16} vertical>
              <PayableSummary amount={Number(values.amountAmount ?? 0)} payable={payable} />
              {problem.message ? (
                <Alert
                  description={isFrozen ? text("unknownResult") : undefined}
                  message={problem.message}
                  showIcon
                  type="error"
                />
              ) : null}
              <Flex gap={8} vertical>
                <Button block disabled={blocked || isSaving} htmlType="submit" loading={isSaving} type="primary">
                  {isFrozen && !isSaving ? t("actions.retry") : t("payments.record")}
                </Button>
                <Button block disabled={isSaving} onClick={discard.onCancel}>{t("actions.cancel")}</Button>
              </Flex>
              <Typography.Text type="secondary">{text("pendingNote")}</Typography.Text>
            </Flex>
          </Card>
        </Col>
      </Row>
    </Form>
  );
};
