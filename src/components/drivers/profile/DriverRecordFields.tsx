/** Các ô nhập của một nhóm giấy tờ, sinh từ khai báo ở `constants/driverRecords`. */
import { Col, DatePicker, Form, Input, Radio, Row, Select, Switch, type FormInstance, type FormItemProps } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FleetPicker } from "@/components/forms/FleetPicker";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { MoneyInput } from "@/components/forms/MoneyInput";
import { NumberInput } from "@/components/forms/NumberInput";
import { CURRENCY_OPTIONS } from "@/constants/currency";
import type { DriverRecordField } from "@/constants/driverRecords";
import type { Document } from "@/types/documents/document.types";
import { hasValue } from "@/utils/drivers/driverIntake";
import { nowInVietnam } from "@/utils/drivers/driverRecordValues";
import { LICENSE_CLASSES } from "@/utils/drivers/licenseClass";
import { DATE_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { numberRangeRule, phoneNumberRule } from "@/utils/forms/fieldValidators";

const FULL_WIDTH = { width: "100%" };

/** Nơi đặt ô khi nhóm này chỉ là một phần của form lớn. Nhóm được bỏ trống, nhưng đã nhập thì phải nhập đủ. */
interface OptionalGroup {
  keys: readonly string[];
  path: readonly string[];
}

interface DriverRecordFieldsProps {
  documents?: readonly Document[];
  fields: readonly DriverRecordField[];
  form: FormInstance<Record<string, unknown>>;
  /** Đường dẫn của nhóm trong form, ví dụ `["groups", "licenses"]`. */
  path?: readonly string[];
  /** Bề rộng mỗi ô từ màn vừa trở lên, tính theo 24 cột. */
  span?: number;
}

const FieldInput = ({ documents, field, ...input }: { documents: readonly Document[]; field: DriverRecordField }) => {
  const { t } = useTranslation();
  const { kind, maxLength, options = [], pastOrPresent, precision } = field;
  const today = pastOrPresent ? nowInVietnam() : undefined;
  const disabledDate = today ? (current: dayjs.Dayjs) => current.isAfter(today, "day") : undefined;

  switch (kind) {
    case "boolean":
      return <Switch {...input} />;
    case "currency":
      return <EnumSelect {...input} options={CURRENCY_OPTIONS} />;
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
    case "licenseClass": {
      const current = typeof (input as { value?: unknown }).value === "string"
        ? String((input as { value?: string }).value).trim()
        : "";
      const licenseOptions = LICENSE_CLASSES.map((value) => ({
        label: t(`driverProfile.licenseClasses.${value}`),
        value: value as string,
      }));
      if (current && !LICENSE_CLASSES.some((code) => code === current)) {
        licenseOptions.push({ label: current, value: current });
      }
      return (
        <Select
          {...input}
          defaultActiveFirstOption={false}
          onInputKeyDown={(event) => {
            if (event.key === "Tab") event.stopPropagation();
          }}
          optionFilterProp="label"
          options={licenseOptions}
          showSearch
        />
      );
    }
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
      return <NumberInput {...input} precision={precision} />;
    case "select":
      return <EnumSelect {...input} options={options.map((value) => ({ label: t(`driverProfile.values.${value}`), value }))} />;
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

const useRules = (field: DriverRecordField, label: string, group?: OptionalGroup): FormItemProps["rules"] => {
  const { t } = useTranslation();
  const invalid = t("driverProfile.validation.invalid", { field: label });
  const required = { message: t("driverProfile.validation.required", { field: label }), required: true };
  return [
    ...(field.required && !group ? [required] : []),
    ...(field.required && group
      ? [({ getFieldValue }: Pick<FormInstance, "getFieldValue">) => ({
          validator: (_: unknown, value: unknown) => {
            const isStarted = group.keys.some((key) => hasValue(getFieldValue([...group.path, key])));
            return isStarted && !hasValue(value)
              ? Promise.reject(new Error(t("driverProfile.validation.requiredInGroup", { field: label })))
              : Promise.resolve();
          },
        })]
      : []),
    ...(field.kind === "select" && field.options?.length
      ? [allowedEnumRule(field.options, t("forms.enum.legacyValue"))]
      : []),
    ...(field.kind === "currency"
      ? [allowedEnumRule(CURRENCY_OPTIONS.map((opt) => opt.value), t("forms.enum.legacyValue"))]
      : []),
    ...(field.kind === "number" && (field.min !== undefined || field.max !== undefined)
      ? [
          numberRangeRule({
            max: field.max,
            message:
              field.min !== undefined && field.max !== undefined
                ? t("forms.validation.range", { max: field.max, min: field.min })
                : field.min !== undefined
                  ? t("forms.validation.minValue", { min: field.min })
                  : invalid,
            min: field.min,
          }),
        ]
      : []),
    ...(field.key === "phoneNumber" ? [phoneNumberRule(t("forms.validation.phoneInvalid"))] : []),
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

interface FieldItemProps {
  documents: readonly Document[];
  field: DriverRecordField;
  group?: OptionalGroup;
}

const FieldItem = ({ documents, field, group }: FieldItemProps) => {
  const { t } = useTranslation();
  const label = t(`driverProfile.fields.${field.label ?? field.key}`);
  return (
    <Form.Item
      dependencies={group?.keys.filter((key) => key !== field.key).map((key) => [...group.path, key])}
      extra={field.key === "latitude" ? t("driverProfile.placeHint") : undefined}
      label={label}
      name={group ? [...group.path, field.key] : field.key}
      rules={useRules(field, label, group)}
      valuePropName={field.kind === "boolean" ? "checked" : "value"}
    >
      <FieldInput documents={documents} field={field} />
    </Form.Item>
  );
};

/** Ô phụ thuộc câu có/không chỉ hiện khi câu đó được trả lời "có". */
const Dependent = ({ children, form, on }: { children: ReactNode; form: DriverRecordFieldsProps["form"]; on: string }) =>
  Form.useWatch(on, form) === true ? <>{children}</> : null;

/** Các ô, đặt trong một `Row` có sẵn. */
export const DriverRecordCols = ({ documents = [], fields, form, path, span = 12 }: DriverRecordFieldsProps) => (
  <>
    {fields.map((field) => {
      const group = path ? { keys: fields.map(({ key }) => key), path } : undefined;
      const item = (
        <Col key={field.key} md={field.kind === "textarea" ? 24 : span} sm={field.kind === "textarea" ? 24 : 12} xs={24}>
          <FieldItem documents={documents} field={field} group={group} />
        </Col>
      );
      return field.dependsOn ? <Dependent form={form} key={field.key} on={field.dependsOn}>{item}</Dependent> : item;
    })}
  </>
);

export const DriverRecordFields = (props: DriverRecordFieldsProps) => (
  <Row gutter={[16, 0]}>
    <DriverRecordCols {...props} />
  </Row>
);
