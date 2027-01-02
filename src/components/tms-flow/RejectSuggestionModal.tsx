/** Không dùng đề xuất thì phải chọn lý do; backend lưu lại để xem lại cách chấm điểm. */
import { Form, Input, Radio, Typography } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { ApiError } from "@/types/api.types";
import {
  applyBackendFieldErrors,
  hasBackendFieldErrors,
  type FieldErrorFormTarget,
} from "@/utils/forms/backendFieldErrors";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";
import { apiErrorText } from "@/utils/http/apiErrorText";

const REASONS = ["vehicle", "driver", "equipment", "schedule", "other"] as const;
const REASON_MAX = 1000;
const FIELD_MAP = { reason: "note" } as const;

interface RejectSuggestionModalProps {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void | Promise<unknown>;
  open: boolean;
  truckNumber: string;
}

interface RejectValues {
  choice: (typeof REASONS)[number];
  note?: string;
}

export function RejectSuggestionModal({ isSaving, onClose, onSubmit, open, truckNumber }: RejectSuggestionModalProps) {
  const { t } = useTranslation();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<RejectValues>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const closeAndReset = () => {
    setSubmitError(null);
    form.resetFields();
    onClose();
  };
  const discard = useFormDiscardConfirm(form, closeAndReset);
  const choice = Form.useWatch("choice", form);
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.reject.${key}`, values);

  const submit = ({ choice: picked, note = "" }: RejectValues) =>
    void guard(async () => {
      setSubmitError(null);
      try {
        await onSubmit([picked === "other" ? "" : text(`reasons.${picked}`), note.trim()].filter(Boolean).join(". "));
        discard.resetDirty();
      } catch (failure) {
        const apiError = failure as ApiError;
        if (hasBackendFieldErrors(apiError)) {
          applyBackendFieldErrors(
            form as unknown as FieldErrorFormTarget,
            apiError.errors ?? {},
            FIELD_MAP,
          );
          setSubmitError(null);
          return;
        }
        setSubmitError(apiErrorText(failure, t, t("notifications.apiFallback.generic")));
      }
    });

  return (
    <ResourceModalFrame
      cancelText={text("back")}
      confirmLoading={isSaving}
      destroyOnHidden
      errorAlert={submitError}
      okButtonProps={{ disabled: !choice }}
      okText={text("save")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      size="compact"
      title={text("title", { truck: truckNumber })}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        onKeyDown={preventEnterSubmit}
        onValuesChange={discard.markDirty}
        scrollToFirstError
        validateTrigger="onBlur"
      >
        <Form.Item label={text("question")} name="choice">
          <Radio.Group className="dispatch-reject-reasons">
            {REASONS.map((reason) => (
              <Radio key={reason} value={reason}>{text(`reasons.${reason}`)}</Radio>
            ))}
          </Radio.Group>
        </Form.Item>
        <Form.Item
          dependencies={["choice"]}
          label={text("note")}
          name="note"
          rules={[{ required: choice === "other", whitespace: true, message: text("noteRequired") }]}
        >
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={REASON_MAX - 100} />
        </Form.Item>
        <Typography.Text type="secondary">{text("hint")}</Typography.Text>
      </Form>
    </ResourceModalFrame>
  );
}
