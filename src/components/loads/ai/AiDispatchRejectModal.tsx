import { Form, Input, Modal, Space, Typography } from "antd";
import { CloseCircleOutlined } from "@ant-design/icons";
import { useLayoutEffect } from "react";

import type { AiDispatchCandidate } from "@/types/ai/ai.types";

const { Paragraph, Text } = Typography;

interface AiDispatchRejectModalProps {
  open: boolean;
  candidate: AiDispatchCandidate | null;
  isRejecting: boolean;
  /** Called with the validated reason; a rejection is reported by the caller's hook. */
  onConfirm: (reason: string) => Promise<void>;
  onCancel: () => void;
}

/** Asks for a 3–500 character reason before rejecting one AI suggestion. */
export function AiDispatchRejectModal({
  open,
  candidate,
  isRejecting,
  onConfirm,
  onCancel,
}: AiDispatchRejectModalProps) {
  const [form] = Form.useForm<{ reason: string }>();
  useLayoutEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await onConfirm(values.reason);
    } catch {
      // Form validation error; request errors are handled by useLoadAiDispatch.
    }
  };

  return (
    <Modal
      title={
        <Space>
          <CloseCircleOutlined style={{ color: "#ff4d4f" }} />
          <span>Từ chối phương án điều phối</span>
        </Space>
      }
      open={open}
      onOk={() => void handleOk()}
      onCancel={onCancel}
      okText="Gửi từ chối"
      cancelText="Hủy"
      confirmLoading={isRejecting}
      okButtonProps={{ disabled: isRejecting }}
      destroyOnHidden
    >
      <Paragraph>
        Vui lòng nêu lý do từ chối gợi ý xe <Text strong>{candidate?.truckNumber}</Text> để hệ thống AI học hỏi và điều chỉnh trọng số tối ưu.
      </Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item
          name="reason"
          label="Lý do từ chối (bắt buộc, 3 - 500 ký tự)"
          rules={[
            { required: true, message: "Vui lòng nhập lý do từ chối" },
            { min: 3, message: "Lý do phải có ít nhất 3 ký tự" },
            { max: 500, message: "Lý do không được vượt quá 500 ký tự" },
          ]}
        >
          <Input.TextArea
            rows={4}
            placeholder="Ví dụ: Xe này đang cần ưu tiên cho đơn hàng lạnh quan trọng hơn vào buổi chiều..."
            maxLength={500}
            showCount
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
