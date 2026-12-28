/**
 * Form khách hàng, dùng chung cho hộp thêm nhanh, trang thêm và trang sửa.
 * Trạng thái chỉ hiện khi sửa vì khách mới luôn đang hoạt động; địa chỉ và ghi chú thu gọn trong hộp thêm nhanh.
 */
import { Col, Collapse, Form, Input, Row, Segmented, Switch } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { AddressFields } from "@/components/forms/AddressFields";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import { NumberInput } from "@/components/forms/NumberInput";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/constants/currency";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { CUSTOMER_STATUSES, customerStatusLabel } from "@/utils/customers/customerDisplay";
import { phoneNumberRule, vietnamTaxIdRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

export interface CustomerFormProps extends EntityFormProps {
  addressExpanded?: boolean;
  onAddressExpandedChange?: (expanded: boolean) => void;
}

const toCustomerCode = (value: unknown) =>
  typeof value === "string" ? value.toUpperCase().replace(/\s+/g, "") : value;

const Half = ({ children }: { children: ReactNode }) => <Col md={12} xs={24}>{children}</Col>;

export const CustomerForm = ({
  addressExpanded,
  disabled,
  form,
  formId,
  initialValues,
  isEdit = false,
  isModal = false,
  onAddressExpandedChange,
  onCancel,
  onFinish,
  onValuesChange,
  saveButtonProps,
}: CustomerFormProps) => {
  const { t } = useTranslation();
  const text = (key: string) => t(`customers.form.${key}`);
  const example = (value: string) => t("customers.form.example", { value });
  const maxLength = (max: number) => ({ max, message: t("customers.form.tooLong", { max }) });

  const address = (
    <>
      <AddressFields includeCoordinates={false} prefix="address" required={false} />
      <Form.Item label={t("customers.info.notes")} name="notes">
        <Input.TextArea placeholder={text("notesHint")} rows={3} />
      </Form.Item>
    </>
  );

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={{
        isVatExempt: false,
        status: "ACTIVE",
        ...(isEdit ? {} : { defaultCurrency: DEFAULT_CURRENCY }),
        ...initialValues,
      }}
      layout="vertical"
      onFinish={onFinish}
      onKeyDown={preventEnterSubmit}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <FormSection title={text("company")}>
        <Row gutter={[16, 0]}>
          <Col md={isEdit ? 12 : 24} xs={24}>
            <Form.Item
              label={text("name")}
              name="name"
              rules={[{ message: text("nameRequired"), required: true, whitespace: true }]}
            >
              <Input placeholder={example("Công ty TNHH Minh Phát")} />
            </Form.Item>
          </Col>
          {isEdit ? (
            <Half>
              <Form.Item
                label={t("customers.info.status")}
                name="status"
                rules={[{ message: text("statusRequired"), required: true }]}
              >
                <Segmented
                  block
                  options={CUSTOMER_STATUSES.map((value) => ({ label: customerStatusLabel(value, t), value }))}
                />
              </Form.Item>
            </Half>
          ) : (
            <Form.Item hidden name="status">
              <Input />
            </Form.Item>
          )}
          <Half>
            <Form.Item
              extra={text("codeHint")}
              label={t("customers.info.code")}
              name="code"
              normalize={toCustomerCode}
              rules={[{ message: text("codeInvalid"), pattern: /^[A-Z0-9][A-Z0-9_-]{0,31}$/ }]}
            >
              <Input maxLength={32} placeholder={example("MINHPHAT")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              dependencies={["addressCountry"]}
              label={t("customers.info.taxId")}
              name="taxId"
              rules={[
                ({ getFieldValue }) =>
                  vietnamTaxIdRule(
                    () => getFieldValue("addressCountry"),
                    t("forms.validation.taxIdInvalid"),
                  ),
              ]}
            >
              <Input placeholder={example("0312345678")} />
            </Form.Item>
          </Half>
        </Row>
      </FormSection>

      <FormSection title={t("customers.info.contact")}>
        <Row gutter={[16, 0]}>
          <Half>
            <Form.Item
              label={t("customers.info.email")}
              name="email"
              rules={[{ message: text("emailInvalid"), type: "email" }]}
            >
              <Input placeholder={example("ketoan@congty.vn")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={t("customers.info.phone")}
              name="phone"
              rules={[phoneNumberRule(t("forms.validation.phoneInvalid"))]}
            >
              <Input inputMode="tel" placeholder={example("028 3822 1234")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item label={t("customers.info.contactName")} name="contactName" rules={[maxLength(200)]}>
              <Input placeholder={example("Lê Thu Hà")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={t("customers.info.contactPhone")}
              name="contactPhone"
              rules={[maxLength(50), phoneNumberRule(t("forms.validation.phoneInvalid"))]}
            >
              <Input inputMode="tel" placeholder={example("0901 234 567")} />
            </Form.Item>
          </Half>
        </Row>
      </FormSection>

      <FormSection title={t("customers.info.billing")}>
        <Row gutter={[16, 0]}>
          <Half>
            <Form.Item
              extra={text("termsHint")}
              label={t("customers.info.terms")}
              name="paymentTermsDays"
              rules={[{ message: text("termsInvalid"), min: 0, type: "number" }]}
            >
              <NumberInput placeholder={example("30")} precision={0} unit={text("day")} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={t("customers.info.currency")}
              name="defaultCurrency"
              rules={[allowedEnumRule(CURRENCY_OPTIONS.map((opt) => opt.value), t("forms.enum.legacyValue"))]}
            >
              <EnumSelect options={CURRENCY_OPTIONS} />
            </Form.Item>
          </Half>
          <Col span={24}>
            <Form.Item label={t("customers.vatExempt")} name="isVatExempt" valuePropName="checked">
              <Switch checkedChildren={t("common.yes")} unCheckedChildren={t("common.no")} />
            </Form.Item>
          </Col>
        </Row>
      </FormSection>

      <FormSection title={text("address")}>
        {isModal ? (
          <Collapse
            ghost
            {...(addressExpanded === undefined
              ? {}
              : {
                  activeKey: addressExpanded ? ["address"] : [],
                  onChange: (keys: string | string[]) => onAddressExpandedChange?.(keys.includes("address")),
                })}
            items={[{ children: address, forceRender: true, key: "address", label: text("addressMore") }]}
          />
        ) : (
          address
        )}
      </FormSection>

      {isModal ? null : (
        <FormFooterBar
          onCancel={onCancel}
          saveButtonProps={saveButtonProps}
          saveText={isEdit ? t("crud.saveChanges") : t("customers.create")}
        />
      )}
    </Form>
  );
};
