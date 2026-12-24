import { InfoCircleOutlined, MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  type InputNumberProps,
  Select,
  Space,
  Switch,
  Tooltip,
} from "antd";
import type { Rule } from "antd/es/form";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { translateOptional } from "@/locales";

import { EntityPicker } from "@/components/forms/EntityPicker";
import type { ResourceFormField } from "@/types/crud/resourceForm.types";
import { DATE_DISPLAY_FORMAT, DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

/**
 * Bọc `InputNumber` trong `Space.Compact` kèm đơn vị nhưng vẫn chuyển tiếp
 * trực tiếp props của `Form.Item` (`value`, `onChange`, `onBlur`, `id`…) xuống `InputNumber`.
 */
const UnitInputNumber = ({
  unit,
  style,
  ...props
}: InputNumberProps & { unit: string }) => (
  <Space.Compact style={{ width: "100%" }}>
    <InputNumber {...props} style={{ width: "100%", ...style }} />
    <span className="ant-input-group-addon">{unit}</span>
  </Space.Compact>
);

interface FieldRendererProps {
  field: ResourceFormField;
  listNamePrefix?: number;
  dirtyFields?: Set<string>;
  isEdit?: boolean;
}

/** Repeating pickup/delivery stop rows of the trip form. */
const TripStopsField = () => {
  const { t } = useTranslation();
  const stopFields: readonly ResourceFormField[] = [
    { control: "text", name: "type", required: true },
    { control: "number", min: 1, name: "order", required: true },
    {
      control: "relation",
      name: "loadId",
      relationResource: "loads",
      required: true,
      relationLabelFormat: (r: Record<string, unknown>) =>
        r.name ? `Load #${r.number ?? ""} ${r.name}` : String(r.id ?? ""),
    },
    { control: "text", name: "addressLine1", required: true },
    { control: "text", name: "addressLine2" },
    { control: "text", name: "addressCity", required: true },
    { control: "text", name: "addressState", required: true },
    { control: "text", name: "addressZipCode", required: true },
    { control: "text", name: "addressCountry", required: true },
    { control: "number", min: -90, max: 90, name: "locationLatitude", required: true },
    { control: "number", min: -180, max: 180, name: "locationLongitude", required: true },
  ];

  return (
    <Form.List
      name="stops"
      rules={[
        {
          validator: async (_, stops: unknown[]) => {
            if (!Array.isArray(stops) || stops.length === 0) {
              throw new Error(t("forms.validation.stopRequired"));
            }
          },
        },
      ]}
    >
      {(fields, { add, remove }, { errors }) => (
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          {fields.map(({ key, name }) => (
            <Space align="start" key={key} style={{ width: "100%" }} wrap>
              {stopFields.map((field) => (
                <FieldRenderer field={field} key={field.name} listNamePrefix={name} />
              ))}
              <Button
                aria-label={t("forms.actions.removeStop")}
                icon={<MinusCircleOutlined />}
                onClick={() => remove(name)}
              />
            </Space>
          ))}
          <Button icon={<PlusOutlined />} onClick={() => add()} type="dashed">
            {t("forms.actions.addStop")}
          </Button>
          <Form.ErrorList errors={errors} />
        </Space>
      )}
    </Form.List>
  );
};

/** Renders one backend-confirmed form field with the matching Ant Design control. */
export const FieldRenderer = ({ field, listNamePrefix, dirtyFields }: FieldRendererProps) => {
  const { i18n, t } = useTranslation();
  const form = Form.useFormInstance();
  // Lắng nghe tài xế chính để loại trừ khỏi danh sách tài xế phụ
  const mainDriverId = Form.useWatch("mainDriverId", form);

  if (field.control === "tripStops") {
    return <TripStopsField />;
  }

  // Trường server sở hữu: render `disabled` chứ KHÔNG bỏ khỏi form. antd giữ giá
  // trị của field `disabled` trong form store, nên giá trị gốc được gửi lại nguyên
  // vẹn khi update — đúng cả khi backend PUT là full-replace lẫn partial.
  const isReadOnly = field.readOnly === true;

  const fieldLabelKey = `forms.fields.${field.name}`;
  const labelText = translateOptional(
    i18n,
    (key) => t(key),
    fieldLabelKey,
    field.name.replace(/([A-Z])/g, " $1").replace(/^./, (value) => value.toUpperCase()),
  );
  const isDirty = dirtyFields?.has(field.name);
  const readOnlyReasonKey = `forms.readOnlyReason.${field.name}`;
  const hasReason = i18n.exists(readOnlyReasonKey);
  const readOnlyReason = translateOptional(i18n, (key) => t(key), readOnlyReasonKey, "");

  const label = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <span>{labelText}</span>
      {isDirty && (
        <Tooltip title={t("crud.fieldModified", "Đã thay đổi so với giá trị gốc")}>
          <span
            aria-label={t("crud.fieldModified", "Đã thay đổi")}
            className="dirty-indicator"
            style={{
              display: "inline-block",
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: "#fa8c16",
              marginLeft: 2,
            }}
          />
        </Tooltip>
      )}
      {isReadOnly && hasReason && (
        <Tooltip title={readOnlyReason}>
          <InfoCircleOutlined style={{ color: "rgba(0, 0, 0, 0.45)", fontSize: 13 }} />
        </Tooltip>
      )}
    </span>
  );

  const rules: Rule[] = [
    ...(field.required && field.control !== "boolean" && !isReadOnly
      ? [
          {
            required: true,
            message: t(`forms.validation.${field.name}Required`, {
              defaultValue: t("forms.validation.requiredField", {
                field: labelText,
                defaultValue: t("forms.validation.required"),
              }),
            }),
          },
        ]
      : []),
    ...(field.control === "email"
      ? [{ type: "email" as const, message: t("forms.validation.email") }]
      : []),
    ...(field.control === "uuid"
      ? [{ pattern: UUID_PATTERN, message: t("forms.validation.uuid") }]
      : []),
    ...(field.pattern
      ? [{ pattern: field.pattern, message: t("forms.validation.pattern") }]
      : []),
  ];

  // Ràng buộc tài xế phụ không được trùng tài xế chính
  if (field.name === "secondaryDriverId") {
    rules.push(({ getFieldValue }) => ({
      validator(_, value) {
        if (!value || value !== getFieldValue("mainDriverId")) {
          return Promise.resolve();
        }
        return Promise.reject(new Error(t("forms.validation.driverDuplicate")));
      },
    }));
  }

  const name = listNamePrefix === undefined
    ? field.name
    : [listNamePrefix, field.name];
  const extra = field.helperTextKey ? t(field.helperTextKey) : undefined;
  const placeholder = field.placeholderKey
    ? t(field.placeholderKey)
    : field.placeholder ??
      (field.control === "datetime"
        ? t("contractAlignment.instantHelp")
        : field.control === "relation"
          ? t("crud.selectPlaceholder", { label: labelText.toLowerCase() })
          : undefined);

  const componentType = field.component ?? (field.control === "boolean" ? "checkbox" : field.control);

  const sharedProps = {
    extra,
    label,
    name,
    rules,
    ...(field.name === "secondaryDriverId" ? { dependencies: ["mainDriverId"] } : {}),
    ...(field.control === "boolean" || componentType === "switch" ? { valuePropName: "checked" } : {}),
    ...(componentType === "multiSelect"
      ? {
          getValueProps: (value: unknown) => ({
            value: Array.isArray(value)
              ? value
              : typeof value === "string" && value.length > 0
                ? value.split(",").map((s) => s.trim()).filter(Boolean)
                : [],
          }),
          normalize: (value: unknown) =>
            Array.isArray(value) ? value.join(", ") : value,
        }
      : {}),
    ...(field.control === "datetime" || field.control === "date"
      ? {
          getValueProps: (value: unknown) => {
            if (value === null || value === undefined || value === "") {
              return { value: undefined };
            }
            const parsed = dayjs.isDayjs(value)
              ? value
              : typeof value === "string" || typeof value === "number" || value instanceof Date
                ? dayjs(value)
                : undefined;
            return { value: parsed?.isValid() ? parsed : undefined };
          },
          normalize: (value: unknown) => {
            if (!dayjs.isDayjs(value) || !value.isValid()) return value;
            return field.control === "date"
              ? value.format("YYYY-MM-DD")
              : value.toISOString();
          },
        }
      : {}),
    ...(field.uppercase
      ? {
          normalize: (value: unknown) =>
            typeof value === "string" ? value.toUpperCase() : value,
        }
      : {}),
    ...(field.selectMode === "tags"
      ? {
          getValueProps: (value: unknown) => ({
            value: Array.isArray(value) ? value : value == null || value === "" ? [] : [value],
          }),
          normalize: (value: unknown) =>
            Array.isArray(value) ? value.at(-1) : value,
        }
      : {}),
  };

  const max = typeof field.max === "function" ? field.max() : field.max;

  let control: ReactNode;

  if (componentType === "switch") {
    control = (
      <Switch
        checkedChildren={t("common.yes", "Bật")}
        disabled={isReadOnly}
        unCheckedChildren={t("common.no", "Tắt")}
      />
    );
  } else if (componentType === "multiSelect") {
    control = (
      <Select
        allowClear
        disabled={isReadOnly}
        mode="tags"
        options={field.options?.map((value) => ({
          label: translateOptional(i18n, (key) => t(key), `forms.options.${value}`, value),
          value,
        }))}
        placeholder={placeholder}
        style={{ width: "100%" }}
      />
    );
  } else if (field.control === "boolean" || componentType === "checkbox") {
    control = <Checkbox disabled={isReadOnly} />;
  } else if (field.control === "number" || componentType === "number") {
    control = field.unit ? (
      <UnitInputNumber
        disabled={isReadOnly}
        max={max}
        min={field.min}
        placeholder={placeholder}
        stringMode={field.stringMode}
        unit={field.unit}
      />
    ) : (
      <InputNumber
        disabled={isReadOnly}
        max={max}
        min={field.min}
        placeholder={placeholder}
        stringMode={field.stringMode}
        style={{ width: "100%" }}
      />
    );
  } else if (field.control === "select" || componentType === "select") {
    control = (
      <Select
        allowClear={!field.required}
        disabled={isReadOnly}
        mode={field.selectMode}
        options={field.options?.map((value) => ({
          label: translateOptional(i18n, (key) => t(key), `forms.options.${value}`, value),
          value,
        }))}
        placeholder={placeholder}
        style={{ width: "100%" }}
      />
    );
  } else if (field.control === "relation" || componentType === "entityPicker") {
    const excludeValues =
      field.name === "secondaryDriverId" && mainDriverId ? [String(mainDriverId)] : undefined;
    control = (
      <EntityPicker
        disabled={isReadOnly}
        excludeValues={excludeValues}
        infiniteScroll={field.relationResource === "loads"}
        {...(field.relationLabelField === undefined
          ? {}
          : { labelField: field.relationLabelField })}
        {...(field.relationLabelFormat === undefined
          ? {}
          : { labelFormat: field.relationLabelFormat })}
        placeholder={placeholder}
        required={field.required}
        resource={field.relationResource ?? ""}
      />
    );
  } else if (field.control === "textarea") {
    control = (
      <Input.TextArea
        disabled={isReadOnly}
        maxLength={field.maxLength}
        placeholder={placeholder}
        rows={3}
        style={{ width: "100%" }}
      />
    );
  } else if (field.control === "datetime" || field.control === "date") {
    control = (
      <DatePicker
        disabled={isReadOnly}
        format={field.control === "date" ? DATE_DISPLAY_FORMAT : DATE_TIME_DISPLAY_FORMAT}
        placeholder={placeholder}
        showTime={field.control === "datetime"}
        style={{ width: "100%" }}
      />
    );
  } else {
    control = (
      <Input
        disabled={isReadOnly}
        maxLength={field.maxLength}
        placeholder={placeholder}
        style={{ width: "100%", ...(field.uppercase ? { textTransform: "uppercase" } : {}) }}
        type={field.control === "email" ? "email" : "text"}
      />
    );
  }

  return <Form.Item {...sharedProps}>{control}</Form.Item>;
};
