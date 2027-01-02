/** Không dùng đề xuất thì phải chọn lý do; backend lưu lại để xem lại cách chấm điểm. */
import { Form, Input, Modal, Radio, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { useFormDiscardConfirm } from "@/hooks/forms/useFormDiscardConfirm";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

const REASONS = ["vehicle", "driver", "equipment", "schedule", "other"] as const;
const REASON_MAX = 1000;

interface RejectSuggestionModalProps {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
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
  const discard = useFormDiscardConfirm(form, () => {
    form.resetFields();
    onClose();
  });
  const choice = Form.useWatch("choice", form);
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.reject.${key}`, values);

  const submit = ({ choice: picked, note = "" }: RejectValues) =>
    void guard(() => onSubmit([picked === "other" ? "" : text(`reasons.${picked}`), note.trim()].filter(Boolean).join(". ")));

  return (
    <Modal
      cancelButtonProps={{ disabled: isSaving }}
      cancelText={text("back")}
      confirmLoading={isSaving}
      destroyOnHidden
      okButtonProps={{ disabled: !choice }}
      okText={text("save")}
      onCancel={discard.onCancel}
      onOk={() => form.submit()}
      open={open}
      title={text("title", { truck: truckNumber })}
    >
      <Form form={form} layout="vertical" onFinish={submit} onKeyDown={preventEnterSubmit} preserve={false}>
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
    </Modal>
  );
}
