import { Button, Card, Col, Flex, Progress, Row, Space, Tag, Tooltip, Typography } from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  TruckOutlined,
  UserOutlined,
} from "@ant-design/icons";

import type { AiDispatchCandidate } from "@/types/ai/ai.types";
import { describeAiCandidate } from "@/utils/ai/aiCandidatePresentation";

const { Text, Paragraph } = Typography;

interface AiDispatchCandidateCardProps {
  candidate: AiDispatchCandidate;
  canApprove: boolean;
  canReject: boolean;
  isExpired: boolean;
  isApproving: boolean;
  isRejecting: boolean;
  /** Candidate whose approval is in flight, for the button spinner. */
  approvingCandidateId: string | undefined;
  onApprove: (candidate: AiDispatchCandidate) => void;
  onReject: (candidate: AiDispatchCandidate) => void;
}

/** One ranked truck/driver suggestion with its utility breakdown and actions. */
export function AiDispatchCandidateCard({
  candidate,
  canApprove,
  canReject,
  isExpired,
  isApproving,
  isRejecting,
  approvingCandidateId,
  onApprove,
  onReject,
}: AiDispatchCandidateCardProps) {
  const view = describeAiCandidate(candidate);
  return (
    <Card
      size="small"
      style={{
        border:
          candidate.rank === 1
            ? "2px solid #1677ff"
            : "1px solid #d9d9d9",
        backgroundColor: view.isExecuted ? "#f6ffed" : view.isRejected ? "#f5f5f5" : "#fff",
        opacity: view.isRejected ? 0.75 : 1,
      }}
      data-testid={`dispatch-candidate-${candidate.id}`}
    >
      <Space direction="vertical" style={{ width: "100%" }} size={12}>
        {/* Tiêu đề ứng viên: Rank, Xe, Tài xế, Điểm */}
        <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
          <Space size="middle" align="center">
            <Tag
              color={candidate.rank == null ? "default" : candidate.rank === 1 ? "gold" : "blue"}
              style={{ fontSize: 14, padding: "2px 8px" }}
            >
              {candidate.rank == null ? "Chưa xếp hạng" : `Hạng #${candidate.rank}`}
            </Tag>
            <Space>
              <TruckOutlined style={{ fontSize: 16 }} />
              <Text strong style={{ fontSize: 15 }}>
                {view.truckNumber}
              </Text>
            </Space>
            <Space>
              <UserOutlined />
              <Text>{candidate.driverName}</Text>
            </Space>
          </Space>

          <Space size="middle" align="center">
            <Tooltip title="Độ tin cậy của thuật toán AI">
              <Tag color="cyan">Tin cậy: {view.confidenceDisplay}</Tag>
            </Tooltip>

            <Tooltip title="Điểm tối ưu tổng hợp (0 - 100)">
              <Tag
                color={
                  view.displayScore == null
                    ? undefined
                    : view.displayScore >= 90
                      ? "green"
                      : view.displayScore >= 80
                        ? "blue"
                        : "warning"
                }
                style={{ fontSize: 14, fontWeight: "bold" }}
              >
                {view.displayScore == null
                  ? "Chưa đủ dữ liệu đánh giá"
                  : `Điểm: ${view.displayScore}/100`}
              </Tag>
            </Tooltip>

            {view.isExecuted && <Tag color="success">Đã gán chuyến</Tag>}
            {view.isRejected && <Tag color="default">Đã từ chối</Tag>}
          </Space>
        </Flex>

        {/* Phân tích 4 tiện ích (Breakdown 4 Utilities) */}
        <div
          style={{
            backgroundColor: "#fafafa",
            padding: "10px 14px",
            borderRadius: 6,
            border: "1px solid #f0f0f0",
          }}
        >
          <Text strong style={{ fontSize: 13, marginBottom: 8, display: "block" }}>
            📊 Phân bổ điểm tiện ích (Utility Breakdown):
          </Text>
          <Row gutter={[16, 8]}>
            {view.utilities.map((row) => (
              <Col key={row.key} xs={24} sm={12} md={6}>
                <Space direction="vertical" style={{ width: "100%" }} size={2}>
                  <Flex justify="space-between">
                    <Text style={{ fontSize: 12 }}>{row.label}</Text>
                    <Text strong style={{ fontSize: 12 }}>
                      {row.score != null ? `${row.score}đ` : "—"}
                    </Text>
                  </Flex>
                  {row.score != null && (
                    <Progress
                      percent={row.score}
                      size="small"
                      strokeColor={row.color}
                      showInfo={false}
                    />
                  )}
                  {row.display && (
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {row.display}
                    </Text>
                  )}
                </Space>
              </Col>
            ))}
          </Row>
        </div>

        {/* Lý do AI xếp hạng (Render text thuần để bảo mật) */}
        <div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            💡 Lý do AI đề xuất:
          </Text>
          <Paragraph style={{ margin: "4px 0 0", color: "#333", whiteSpace: "pre-wrap" }}>
            {candidate.reasoning}
          </Paragraph>
        </div>

        {/* Nút hành động Approve / Reject */}
        {view.isPending && (
          <Flex justify="flex-end" align="center" gap={12}>
            {canReject && (
              <Button
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => onReject(candidate)}
                disabled={isApproving || isRejecting}
                data-testid={`reject-candidate-btn-${candidate.id}`}
              >
                Từ chối (Reject)
              </Button>
            )}

            {canApprove && (
              <Tooltip
                title={
                  isExpired
                    ? "Gợi ý đã hết hạn, không thể phê duyệt"
                    : "Phê duyệt sẽ gán xe và tạo chuyến hàng thực tế"
                }
              >
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => onApprove(candidate)}
                  disabled={isExpired || isApproving || isRejecting}
                  loading={isApproving && approvingCandidateId === candidate.id}
                  data-testid={`approve-candidate-btn-${candidate.id}`}
                >
                  Phê duyệt (Approve)
                </Button>
              </Tooltip>
            )}
          </Flex>
        )}
      </Space>
    </Card>
  );
}
