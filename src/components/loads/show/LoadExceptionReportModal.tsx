/** Báo một sự cố của đơn (POST /api/loads/{id}/exceptions). */
import { App, DatePicker, Form, Input } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { EnumSelect } from "@/components/forms/EnumSelect";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useLoadExceptions } from "@/hooks/loads/useLoadTracking";
import type { ApiError } from "@/types/api.types";
import { LOAD_EXCEPTION_TYPES, type LoadExceptionType } from "@/types/loads/loadTracking.types";
import { applyBackendFieldErrors, hasBackendFieldErrors, type FieldErrorFormTarget } from "@/utils/forms/backendFieldErrors";
import { DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { allowedEnumRule } from "@/utils/forms/enumRule";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { apiErrorText } from "@/utils/http/apiErrorText";

interface ReportValues {
  occurredAt?: Dayjs | null;
  reason: string;
  type: LoadExceptionType;
}

interface LoadExceptionReportModalProps {
  loadId: string;
  onClose: () => void;
  open: boolean;
}

export function LoadExceptionReportModal({ loadId, onClose, open }: LoadExceptionReportModalProps) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const guard = useSubmitGuard();
  const exceptions = useLoadExceptions(loadId);
  const [error, setError] = useState<string | null>(null);
  const [form] = Form.useForm<ReportValues>();
  const closeAndReset = () => {
    form.resetFields();
    setError(null);
    onClose();
  };
  const discard = useFormDiscardConfirm(form, closeAndReset);

  const report = ({ occurredAt, reason, type }: ReportValues) =>
    guard(async () => {
      setError(null);
      try {
        await exceptions.report({ type, reason: reason.trim(), occurredAt: occurredAt ? occurredAt.toISOString() : null });
        discard.resetDirty();
        message.success(t("loadDetail.exceptions.reported"));
        closeAndReset();
      } catch (failure) {
        const apiError = failure as ApiError;
        if (hasBackendFieldErrors(apiError)) {
          applyBackendFieldErrors(form as unknown as FieldErrorFormTarget, apiError.errors ?? {});
          setError(null);
          return;
        }
        setError(apiErrorText(failure, t, t("loadDetail.exceptions.saveError")));
      }
    });

  return (
    <ResourceModalFrame
      cancelText={t("actions.cancel")}
      confirmLoading={exceptions.isSaving}
      destroyOnHidden
      errorAlert={error ? <span data-testid="load-exception-error">{error}</span> : null}
      okText={t("loadDetail.exceptions.report")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      size="compact"
      title={t("loadDetail.exceptions.report")}
    >
      <Form
        form={form}
        initialValues={{ type: "DELAY" }}
        layout="vertical"
        onFinish={(values) => void report(values)}
        onKeyDown={preventEnterSubmit}
        onValuesChange={discard.markDirty}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Form.Item
          label={t("loadDetail.exceptions.type")}
          name="type"
          rules={[
            { required: true, message: t("forms.validation.required") },
            allowedEnumRule(LOAD_EXCEPTION_TYPES, t("forms.enum.legacyValue")),
          ]}
        >
          <EnumSelect
            options={LOAD_EXCEPTION_TYPES.map((type) => ({ value: type, label: t(`loadDetail.exceptions.types.${type}`) }))}
          />
        </Form.Item>
        <Form.Item
          label={t("loadDetail.exceptions.reason")}
          name="reason"
          rules={[{ required: true, whitespace: true, message: t("loadDetail.exceptions.reasonRequired") }]}
        >
          <Input.TextArea data-testid="load-exception-reason" maxLength={1000} rows={3} showCount />
        </Form.Item>
        <Form.Item
          extra={t("loadDetail.exceptions.occurredAtHint")}
          label={t("loadDetail.exceptions.occurredAt")}
          name="occurredAt"
        >
          <DatePicker
            disabledDate={(day) => day.isAfter(dayjs(), "day")}
            format={DATE_TIME_DISPLAY_FORMAT}
            showTime={{ format: "HH:mm" }}
            style={{ width: "100%" }}
          />
        </Form.Item>
      </Form>
    </ResourceModalFrame>
  );
}
