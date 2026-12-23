import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import {
  Alert,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Switch,
} from "antd";

import { ForbiddenState } from "@/components/ui/ErrorStates";
import type {
  DriverProfileField,
} from "@/components/drivers/profile/driverProfileSections";
import {
  dateTimeInHoChiMinh,
  fieldName,
  getErrorMessage,
  getErrorStatus,
  isDayjsValue,
  type ModalMode,
} from "@/components/drivers/profile/driverProfileFields";

const renderFormField = (
  field: DriverProfileField,
  t: TFunction,
) => {
  const rules = [
    ...(field.required ? [{ required: true, message: t("driverProfile.validation.required", { field: fieldName(field, t) }) }] : []),
    ...(field.pattern ? [{ pattern: field.pattern, message: t("driverProfile.validation.invalid", { field: fieldName(field, t) }) }] : []),
    ...(field.kind === "number" && (field.min !== undefined || field.max !== undefined) ? [{
      type: "number" as const,
      ...(field.min !== undefined ? { min: field.min } : {}),
      ...(field.max !== undefined ? { max: field.max } : {}),
      message: t("driverProfile.validation.invalid", { field: fieldName(field, t) }),
    }] : []),
    ...(field.pastOrPresent ? [{
      validator: (_rule: unknown, value: unknown) => {
        if (!isDayjsValue(value)) return Promise.resolve();
        const now = dateTimeInHoChiMinh(new Date().toISOString());
        const candidate = field.kind === "date" ? value.startOf("day") : value;
        const latest = field.kind === "date" ? now?.startOf("day") : now;
        return latest && candidate.isAfter(latest)
          ? Promise.reject(new Error(t("driverProfile.validation.pastOrPresent", { field: fieldName(field, t) })))
          : Promise.resolve();
      },
    }] : []),
  ];
  const label = fieldName(field, t);
  const commonInputProps = field.maxLength ? { maxLength: field.maxLength } : {};
  const todayHcm = field.pastOrPresent ? dateTimeInHoChiMinh(new Date().toISOString()) : undefined;

  let input: ReactNode;
  switch (field.kind) {
    case "textarea": input = <Input.TextArea rows={3} {...commonInputProps} />; break;
    case "date": input = <DatePicker disabledDate={todayHcm ? (current) => current.isAfter(todayHcm, "day") : undefined} style={{ width: "100%" }} format="DD/MM/YYYY" />; break;
    case "datetime": input = <DatePicker showTime={{ use12Hours: false }} disabledDate={todayHcm ? (current) => current.isAfter(todayHcm, "day") : undefined} format="DD/MM/YYYY HH:mm" style={{ width: "100%" }} />; break;
    case "number": input = <InputNumber min={field.min} max={field.max} precision={field.precision} style={{ width: "100%" }} />; break;
    case "boolean": input = <Switch aria-label={label} />; break;
    case "select": input = <Select options={(field.options ?? []).map((value) => ({ value, label: t(`driverProfile.values.${value}`, { defaultValue: value }) }))} />; break;
    default: input = <Input {...commonInputProps} />;
  }

  return <Form.Item key={field.key} name={field.key} label={label} rules={rules} valuePropName={field.kind === "boolean" ? "checked" : "value"}>{input}</Form.Item>;
};

interface FormBodyProps {
  fields: readonly DriverProfileField[];
  form: ReturnType<typeof Form.useForm<Record<string, unknown>>>[0];
  loading: boolean;
  mode: ModalMode;
  onCancel: () => void;
  onFinish: (values: Record<string, unknown>) => void;
  error: unknown;
  t: TFunction;
}

export function FormModalBody({ fields, form, loading, mode, onCancel, onFinish, error, t }: FormBodyProps) {
  return (
    <>
      {error ? <MutationError error={error} /> : null}
      <Form form={form} layout="vertical" onFinish={onFinish} scrollToFirstError={{ block: "center" }}>
        {fields.map((field) => renderFormField(field, t))}
        <Space style={{ display: "flex", justifyContent: "flex-end" }}>
          <Button onClick={onCancel} disabled={loading}>{t("common.cancel")}</Button>
          <Button type="primary" htmlType="submit" loading={loading}>{t(mode === "create" ? "driverProfile.actions.add" : "actions.save")}</Button>
        </Space>
      </Form>
    </>
  );
}

export function FormModal(props: FormBodyProps & { open: boolean }) {
  const { form, fields, loading, mode, open, t, onCancel, onFinish, error } = props;
  return (
    <Modal open={open} title={t(mode === "create" ? "driverProfile.actions.add" : "actions.edit")} onCancel={onCancel} footer={null} destroyOnHidden width={720}>
      <FormModalBody form={form} fields={fields} loading={loading} mode={mode} t={t} onCancel={onCancel} onFinish={onFinish} error={error} />
    </Modal>
  );
}

export function MutationError({ error }: { error: unknown }) {
  const { t } = useTranslation();
  if (getErrorStatus(error) === 403) return <ForbiddenState />;
  return <Alert type="error" showIcon message={t("driverProfile.errors.saveFailed")} description={getErrorMessage(error)} />;
}
