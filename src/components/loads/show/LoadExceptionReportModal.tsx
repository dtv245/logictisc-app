/** Báo một sự cố của đơn (POST /api/loads/{id}/exceptions). */
import { Alert, App, DatePicker, Form, Input, Modal } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { EnumSelect } from "@/components/forms/EnumSelect";
import { allowedEnumRule } from "@/utils/forms/enumRule";

import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { useLoadExceptions } from "@/hooks/loads/useLoadTracking";
import { LOAD_EXCEPTION_TYPES, type LoadExceptionType } from "@/types/loads/loadTracking.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { DATE_TIME_DISPLAY_FORMAT } from "@/utils/forms/dateField";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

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
  const discard = useFormDiscardConfirm(form, onClose);

  const report = ({ occurredAt, reason, type }: ReportValues) =>
    guard(async () => {
      setError(null);
      try {
        await exceptions.report({ type, reason: reason.trim(), occurredAt: occurredAt ? occurredAt.toISOString() : null });
        message.success(t("loadDetail.exceptions.reported"));
        onClose();
      } catch (failure) {
        setError(apiErrorText(failure, t, t("loadDetail.exceptions.saveError")));
      }
    });

  return (
    <Modal
      afterOpenChange={(isOpen) => {
        if (!isOpen) {
          form.resetFields();
          setError(null);
        }
      }}
      cancelText={t("actions.cancel")}
      confirmLoading={exceptions.isSaving}
      forceRender
      okText={t("loadDetail.exceptions.report")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      title={t("loadDetail.exceptions.report")}
    >
      {error ? <Alert data-testid="load-exception-error" message={error} showIcon style={{ marginBottom: 12 }} type="error" /> : null}
      <Form form={form} initialValues={{ type: "DELAY" }} layout="vertical" onFinish={(values) => void report(values)} onKeyDown={preventEnterSubmit}>
        <Form.Item
          label={t("loadDetail.exceptions.type")}
          name="type"
          rules={[
            { required: true },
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
    </Modal>
  );
}
