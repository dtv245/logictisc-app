/** Các ô nhập của một nhóm giấy tờ, sinh từ khai báo ở `constants/driverRecords`. */
import { Col, DatePicker, Form, Input, Radio, Row, Select, Switch, type FormInstance, type FormItemProps } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FleetPicker } from "@/components/forms/FleetPicker";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { NumberInput } from "@/components/forms/NumberInput";
import { CURRENCY_OPTIONS } from "@/constants/currency";
import type { DriverRecordField } from "@/constants/driverRecords";
import type { Document } from "@/types/documents/document.types";
import { nowInVietnam } from "@/utils/drivers/driverRecordValues";
import { DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";

const FULL_WIDTH = { width: "100%" };

interface DriverRecordFieldsProps {
  documents: readonly Document[];
  fields: readonly DriverRecordField[];
  form: FormInstance<Record<string, unknown>>;
}

const FieldInput = ({ documents, field, ...input }: { documents: readonly Document[]; field: DriverRecordField }) => {
  const { t } = useTranslation();
  const { kind, max, maxLength, min, options = [], pastOrPresent, precision } = field;
  const today = pastOrPresent ? nowInVietnam() : undefined;
  const disabledDate = today ? (current: dayjs.Dayjs) => current.isAfter(today, "day") : undefined;

  switch (kind) {
    case "boolean":
      return <Switch {...input} />;
    case "currency":
      return <Select {...input} options={CURRENCY_OPTIONS} />;
    case "date":
    case "day":
      return <DatePicker {...input} disabledDate={disabledDate} format={DATE_DISPLAY_FORMAT} style={FULL_WIDTH} />;
    case "datetime":
      return (
        <DatePicker
          {...input}
          disabledDate={disabledDate}
          format={`${DATE_DISPLAY_FORMAT} HH:mm`}
          showTime={{ format: "HH:mm" }}
          style={FULL_WIDTH}
        />
      );
    case "document":
      return (
        <Select
          {...input}
          allowClear
          options={documents.map(({ description, fileName, id }) => ({ label: description?.trim() || fileName, value: id }))}
        />
      );
    case "money":
      return <MoneyInput {...input} />;
    case "number":
      return <NumberInput {...input} max={max} min={min} precision={precision} />;
    case "select":
      return <Select {...input} options={options.map((value) => ({ label: t(`driverProfile.values.${value}`), value }))} />;
    case "textarea":
      return <Input.TextArea {...input} autoSize={{ maxRows: 6, minRows: 2 }} maxLength={maxLength} />;
    case "trip":
    case "truck":
      return <FleetPicker {...input} resource={`${kind}s`} />;
    case "yesNo":
      return (
        <Radio.Group
          {...input}
          options={[true, false].map((value) => ({ label: t(`driverProfile.values.${value ? "yes" : "no"}`), value }))}
        />
      );
    default:
      return <Input {...input} maxLength={maxLength} />;
  }
};

const useRules = (field: DriverRecordField, label: string): FormItemProps["rules"] => {
  const { t } = useTranslation();
  const invalid = t("driverProfile.validation.invalid", { field: label });
  return [
    ...(field.required ? [{ required: true, message: t("driverProfile.validation.required", { field: label }) }] : []),
    ...(field.pattern ? [{ message: invalid, pattern: field.pattern }] : []),
    ...(field.pastOrPresent
      ? [{
          validator: (_: unknown, value: unknown) =>
            dayjs.isDayjs(value) && value.isAfter(nowInVietnam(), "day")
              ? Promise.reject(new Error(t("driverProfile.validation.pastOrPresent", { field: label })))
              : Promise.resolve(),
        }]
      : []),
  ];
};

const FieldItem = ({ documents, field }: { documents: readonly Document[]; field: DriverRecordField }) => {
  const { t } = useTranslation();
  const label = t(`driverProfile.fields.${field.key}`);
  return (
    <Form.Item
      extra={field.key === "latitude" ? t("driverProfile.placeHint") : undefined}
      label={label}
      name={field.key}
      rules={useRules(field, label)}
      valuePropName={field.kind === "boolean" ? "checked" : "value"}
    >
      <FieldInput documents={documents} field={field} />
    </Form.Item>
  );
};

/** Ô phụ thuộc câu có/không chỉ hiện khi câu đó được trả lời "có". */
const Dependent = ({ children, form, on }: { children: ReactNode; form: DriverRecordFieldsProps["form"]; on: string }) =>
  Form.useWatch(on, form) === true ? <>{children}</> : null;

export const DriverRecordFields = ({ documents, fields, form }: DriverRecordFieldsProps) => (
  <Row gutter={16}>
    {fields.map((field) => {
      const item = (
        <Col key={field.key} sm={field.kind === "textarea" ? 24 : 12} xs={24}>
          <FieldItem documents={documents} field={field} />
        </Col>
      );
      return field.dependsOn ? <Dependent form={form} key={field.key} on={field.dependsOn}>{item}</Dependent> : item;
    })}
  </Row>
);
