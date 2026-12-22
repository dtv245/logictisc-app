import { Alert, Modal, Space, Typography } from "antd";
import { CheckCircleOutlined } from "@ant-design/icons";

import type { AiDispatchCandidate } from "@/types/ai/ai.types";

const { Paragraph } = Typography;

interface AiDispatchApproveModalProps {
  open: boolean;
  loadId: string;
  candidate: AiDispatchCandidate | null;
  isApproving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirms approving one AI suggestion, which creates the real trip. */
export function AiDispatchApproveModal({
  open,
  loadId,
  candidate,
  isApproving,
  onConfirm,
  onCancel,
}: AiDispatchApproveModalProps) {
  return (
    <Modal
      title={
        <Space>
          <CheckCircleOutlined style={{ color: "#52c41a" }} />
          <span>Xác nhận phê duyệt điều phối</span>
        </Space>
      }
      open={open}
      onOk={onConfirm}
      onCancel={onCancel}
      okText="Xác nhận gán chuyến thật"
      cancelText="Hủy"
      confirmLoading={isApproving}
      okButtonProps={{ disabled: isApproving }}
      destroyOnHidden
    >
      <Space direction="vertical" style={{ width: "100%" }} size="middle">
        <Paragraph>
          Bạn có chắc chắn muốn phê duyệt phương án điều phối này cho đơn hàng #{loadId}?
        </Paragraph>
        <div style={{ backgroundColor: "#f6ffed", padding: 12, borderRadius: 6, border: "1px solid #b7eb8f" }}>
          <p style={{ margin: 0 }}>
            <strong>Xe tải chỉ định:</strong> {candidate?.truckNumber}
          </p>
          <p style={{ margin: "4px 0 0" }}>
            <strong>Tài xế nhận lệnh:</strong> {candidate?.driverName}
          </p>
        </div>
        <Alert
          message="Lưu ý vận hành:"
          description="Hành động này sẽ tạo chuyến vận tải (Trip) chính thức trên hệ thống và gửi thông báo gán việc tới tài xế."
          type="warning"
          showIcon
        />
      </Space>
    </Modal>
  );
}
