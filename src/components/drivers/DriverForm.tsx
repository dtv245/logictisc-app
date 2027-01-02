/** Form sửa hồ sơ gốc của tài xế. Giấy tờ, hợp đồng và liên hệ sửa ở từng tab của hồ sơ. */
import { Col, DatePicker, Form, Input, Row } from "antd";
import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { SalaryFields } from "@/components/drivers/SalaryFields";
import { AddressFields } from "@/components/forms/AddressFields";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { FormFooterBar } from "@/components/forms/FormFooterBar";
import { FormSection } from "@/components/forms/FormSection";
import type { EntityFormProps } from "@/types/crud/entityForm.types";
import { splitFullName } from "@/utils/drivers/driverIntake";
import { fromDriverApi, toDriverApi } from "@/utils/drivers/driverSalary";
import { DATE_DISPLAY_FORMAT, isoDateFieldProps } from "@/utils/forms/dateField";
import { phoneNumberRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

const EMPLOYMENT_STATUSES = ["ACTIVE", "ON_LEAVE", "INACTIVE", "TERMINATED"] as const;

const Half = ({ children }: { children: ReactNode }) => <Col sm={12} xs={24}>{children}</Col>;

const joinFullName = (record: Record<string, unknown>): string | undefined => {
  if (typeof record.fullName === "string" && record.fullName.trim()) return record.fullName.trim();
  const joined = [record.firstName, record.lastName]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean)
    .join(" ");
  return joined || undefined;
};

export const DriverForm = ({
  disabled,
  form,
  formId,
  initialValues,
  onCancel,
  onFinish,
  onValuesChange,
  saveButtonProps,
}: EntityFormProps) => {
  const { t } = useTranslation();
  const text = (key: string) => t(`drivers.form.${key}`);
  const formValues = useMemo(() => {
    const base = fromDriverApi(initialValues ?? {});
    const fullName = joinFullName(base);
    return fullName ? { ...base, fullName } : base;
  }, [initialValues]);

  const handleFinish = (values: Record<string, unknown>) => {
    const { fullName, ...rest } = values;
    const names = typeof fullName === "string" ? splitFullName(fullName) : {};
    onFinish?.(toDriverApi({ ...rest, ...names }, initialValues));
  };

  return (
    <Form
      disabled={disabled}
      form={form}
      id={formId}
      initialValues={formValues}
      layout="vertical"
      onFinish={handleFinish}
      onKeyDown={preventEnterSubmit}
      onValuesChange={onValuesChange}
      scrollToFirstError
      validateTrigger="onBlur"
    >
      <FormSection title={text("person")}>
        <Row gutter={[16, 0]}>
          <Col span={24}>
            <Form.Item
              label={text("fullName")}
              name="fullName"
              rules={[
                { message: text("fullNameRequired"), required: true, whitespace: true },
                { message: text("fullNameShort"), pattern: /\S\s+\S/ },
              ]}
            >
              <Input />
            </Form.Item>
          </Col>
          <Half>
            <Form.Item
              label={text("phone")}
              name="phoneNumber"
              rules={[phoneNumberRule(t("forms.validation.phoneInvalid"))]}
            >
              <Input inputMode="tel" />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("email")}
              name="email"
              rules={[
                { message: text("emailRequired"), required: true, whitespace: true },
                { message: text("emailInvalid"), type: "email" },
              ]}
            >
              <Input inputMode="email" />
            </Form.Item>
          </Half>
        </Row>
      </FormSection>
      <FormSection title={text("work")}>
        <Row gutter={[16, 0]}>
          <Half>
            <Form.Item
              {...isoDateFieldProps}
              label={text("joinedDate")}
              name="joinedDate"
              rules={[{ message: text("joinedDateRequired"), required: true }]}
            >
              <DatePicker format={DATE_DISPLAY_FORMAT} style={{ width: "100%" }} />
            </Form.Item>
          </Half>
          <Half>
            <Form.Item
              label={text("status")}
              name="status"
              rules={[
                { message: text("statusRequired"), required: true },
                allowedEnumRule(EMPLOYMENT_STATUSES, t("forms.enum.legacyValue")),
              ]}
            >
              <EnumSelect options={EMPLOYMENT_STATUSES.map((value) => ({ label: t(`drivers.status.${value}`), value }))} />
            </Form.Item>
          </Half>
        </Row>
        <SalaryFields form={form} />
      </FormSection>
      <FormSection title={text("address")}>
        <AddressFields includeCoordinates={false} prefix="address" required={false} />
      </FormSection>
      <FormFooterBar onCancel={onCancel} saveButtonProps={saveButtonProps} saveText={t("crud.saveChanges")} />
    </Form>
  );
};
