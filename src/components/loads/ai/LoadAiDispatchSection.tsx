import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import {
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  ForkOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AiDispatchCandidate } from "@/types/ai/ai.types";
import { apiErrorText } from "@/utils/apiErrorText";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { useLoadAiDispatch } from "@/hooks/ai/useLoadAiDispatch";
import { AiDispatchApproveModal } from "@/components/loads/ai/AiDispatchApproveModal";
import { AiDispatchCandidateCard } from "@/components/loads/ai/AiDispatchCandidateCard";
import { AiDispatchRejectModal } from "@/components/loads/ai/AiDispatchRejectModal";
import { LoadAiGapPanel } from "@/components/loads/ai/LoadAiGapPanel";

const { Text, Title } = Typography;

export interface LoadAiDispatchSectionProps {
  loadId: string;
}

export const LoadAiDispatchSection = ({ loadId }: LoadAiDispatchSectionProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const {
    dispatchState,
    rankingSource,
    expiresAt,
    isExpired,
    suggestions,
    capabilities,
    feasibilityError,
    clearFeasibilityError,
    isLoading,
    isError,
    error,
    refetch,
    runDispatch,
    isRunning,
    latestRunSummary,
    latestRunResultCode,
    suggestedTruckNumber,
    approveSuggestion,
    isApproving,
    rejectSuggestion,
    isRejecting,
  } = useLoadAiDispatch({ loadId });

  // Dialog Approve State
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<AiDispatchCandidate | null>(null);

  // Dialog Reject State
  const [rejectModalOpen, setRejectModalOpen] = useState(false);

  const handleRunDispatch = async () => {
    try {
      const result = await runDispatch();
      const summary = (result as { summary?: string } | undefined)?.summary;
      if (summary) {
        message.info(summary);
      } else {
        message.success(t("notifications.toasts.aiDispatchDone"));
      }
    } catch (err) {
      message.error(apiErrorText(err, t, t("notifications.toasts.aiDispatchFailed")));
    }
  };

  const handleOpenApprove = (candidate: AiDispatchCandidate) => {
    setSelectedCandidate(candidate);
    setApproveModalOpen(true);
  };

  const handleConfirmApprove = async () => {
    if (!selectedCandidate) return;
    try {
      await approveSuggestion(selectedCandidate.id);
      setApproveModalOpen(false);
      setSelectedCandidate(null);
    } catch {
      // Đã được xử lý trong hook useLoadAiDispatch (409, hết hạn...)
    }
  };

  const handleOpenReject = (candidate: AiDispatchCandidate) => {
    setSelectedCandidate(candidate);
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async (reason: string) => {
    if (!selectedCandidate) return;
    await rejectSuggestion({ suggestionId: selectedCandidate.id, reason });
    setRejectModalOpen(false);
    setSelectedCandidate(null);
  };

  const closeDialogs = () => {
    setApproveModalOpen(false);
    setRejectModalOpen(false);
    setSelectedCandidate(null);
  };

  if (dispatchState === "disabled") {
    return null;
  }

  if (isLoading) {
    return (
      <Card style={{ marginBottom: 16 }}>
        <Space direction="vertical" align="center" style={{ width: "100%", padding: 24 }}>
          <Spin size="large" />
          <Text type="secondary">Đang tải gợi ý điều phối xe và tài xế từ AI...</Text>
        </Space>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert
        message="Không thể tải gợi ý điều phối AI"
        description={(error as Error)?.message || "Đã xảy ra lỗi kết nối."}
        type="error"
        showIcon
        action={
          <Button size="small" icon={<ReloadOutlined />} onClick={() => void refetch()}>
            Thử lại
          </Button>
        }
        style={{ marginBottom: 16 }}
      />
    );
  }

  return (
    <div id="ai-dispatch-section" data-testid="load-ai-dispatch-section" style={{ marginBottom: 24 }}>
      {/* Banner lỗi khả thi 409 FEASIBILITY_FAILED */}
      {feasibilityError && (
        <Alert
          message={
            <Space>
              <ExclamationCircleOutlined style={{ color: "#ff4d4f" }} />
              <Text strong style={{ color: "#cf1322" }}>
                {feasibilityError.message}
              </Text>
            </Space>
          }
          description={
            <Space direction="vertical" style={{ width: "100%", marginTop: 8 }}>
              <Text>Lý do từ hệ thống kiểm chứng vận hành thực tế:</Text>
              <ul>
                {feasibilityError.reasons.map((r, idx) => (
                  <li key={idx}>
                    <Text type="secondary">{r}</Text>
                  </li>
                ))}
              </ul>
            </Space>
          }
          type="error"
          closable
          onClose={clearFeasibilityError}
          action={
            <Button size="small" type="primary" danger onClick={() => void refetch()}>
              Làm mới gợi ý
            </Button>
          }
          style={{ marginBottom: 16 }}
          data-testid="feasibility-failed-alert"
        />
      )}

      {/* Card chính của Khu vực AI Điều phối */}
      <Card
        title={
          <Space wrap>
            <Title level={5} style={{ margin: 0 }}>
              🚛 AI Điều Phối & Gợi Ý Ghép Xe (Dispatch Suggestions)
            </Title>
            <Tag color="purple" icon={<SafetyCertificateOutlined />}>
              Chế độ: Bán tự động (Human-in-the-Loop)
            </Tag>
            {latestRunResultCode === "GROQ_RERANKED" ? (
              <Tag color="blue" icon={<ThunderboltOutlined />} data-testid="ai-ranking-groq">
                {t("aiDispatch.ranking.groqReranked")}
              </Tag>
            ) : latestRunResultCode === "LLM_UNAVAILABLE" ? (
              <Tag color="geekblue" icon={<ForkOutlined />} data-testid="ai-ranking-rule-based">
                {t("aiDispatch.ranking.ruleBased")}
              </Tag>
            ) : rankingSource === "llm" ? (
              <Tag color="blue" icon={<ThunderboltOutlined />}>
                AI xếp hạng
              </Tag>
            ) : rankingSource === "optimization_fallback" ? (
              <Tag color="geekblue" icon={<ForkOutlined />}>
                Xếp hạng theo điểm tối ưu
              </Tag>
            ) : null}
          </Space>
        }
        extra={
          expiresAt && (
            <Space>
              <ClockCircleOutlined style={{ color: isExpired ? "#ff4d4f" : "#faad14" }} />
              <Text type={isExpired ? "danger" : "secondary"}>
                {isExpired
                  ? "Gợi ý đã hết hạn"
                  : `Hết hạn lúc: ${formatDateTime(expiresAt)}`}
              </Text>
              {isExpired && (
                <Button
                  size="small"
                  icon={<ReloadOutlined />}
                  loading={isRunning}
                  onClick={() => void handleRunDispatch()}
                >
                  Tính lại
                </Button>
              )}
            </Space>
          )
        }
        style={{ marginBottom: 16 }}
      >
        {/* Render theo từng dispatchState */}
        {dispatchState === "not_started" && (
          <Empty
            description="Chưa khởi chạy gợi ý điều phối cho đơn hàng này."
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              loading={isRunning}
              onClick={() => void handleRunDispatch()}
              data-testid="ai-run-dispatch-btn"
            >
              Yêu cầu AI phân tích gợi ý
            </Button>
          </Empty>
        )}

        {(dispatchState === "pending" || isRunning) && (
          <Space direction="vertical" align="center" style={{ width: "100%", padding: 32 }}>
            <Spin size="large" />
            <Text strong>Đang gửi yêu cầu điều phối…</Text>
            <Text type="secondary">
              Đang kiểm tra dữ liệu khả dụng…
            </Text>
          </Space>
        )}

        {dispatchState === "evidence_unavailable" && (
          <Alert
            message="Lượt chạy đã kết thúc nhưng chưa đủ bằng chứng điều phối"
            description={latestRunSummary || "Chưa có đủ dữ liệu đã xác thực để tạo đề xuất điều phối."}
            type="warning"
            showIcon
            action={
              capabilities.canRerun && (
                <Button size="small" loading={isRunning} onClick={() => void handleRunDispatch()}>
                  Chạy lại
                </Button>
              )
            }
            data-testid="ai-evidence-unavailable-alert"
          />
        )}

        {dispatchState === "assigned" && (
          <Alert
            message="Đơn hàng đã được gán"
            description={suggestedTruckNumber
              ? `Xe đang được gán: ${suggestedTruckNumber}.`
              : "Đơn hàng đã có xe được gán."}
            type="success"
            showIcon
            data-testid="ai-dispatch-assigned-alert"
          />
        )}

        {dispatchState === "blocked_by_gap" && (
          <Space direction="vertical" style={{ width: "100%" }}>
            <Alert
              message="Chưa thể đề xuất điều phối vì Load thiếu dữ liệu bắt buộc"
              description="Xử lý các gap bên dưới rồi chạy lại điều phối."
              type="warning"
              showIcon
            />
            <LoadAiGapPanel loadId={loadId} />
          </Space>
        )}

        {dispatchState === "expired" && (
          <Alert
            message="Các gợi ý điều phối trước đây đã hết hạn hiệu lực"
            description="Hiện trạng đội xe, vị trí thực tế và giờ lái HOS của tài xế đã thay đổi. Vui lòng bấm Tính lại để AI lập danh sách mới nhất."
            type="warning"
            showIcon
            action={
              <Button
                type="primary"
                size="small"
                icon={<ReloadOutlined />}
                loading={isRunning}
                onClick={() => void handleRunDispatch()}
              >
                Tính lại gợi ý mới
              </Button>
            }
          />
        )}

        {dispatchState === "failed" && (
          <Alert
            message="Không thể tạo gợi ý điều phối xe"
            description="Hệ thống tối ưu hoá gặp sự cố hoặc không tìm thấy xe tải phù hợp tiêu chí hàng hóa."
            type="error"
            showIcon
            action={
              <Button
                size="small"
                icon={<ReloadOutlined />}
                loading={isRunning}
                onClick={() => void handleRunDispatch()}
              >
                Thử lại
              </Button>
            }
          />
        )}

        {dispatchState === "ready" && (
          <Space direction="vertical" style={{ width: "100%" }} size="middle">
            {suggestions.length === 0 ? (
              <Empty
                description={
                  suggestedTruckNumber
                    ? `Đơn hàng đã được gán xe ${suggestedTruckNumber}. Không còn quyết định AI nào chờ duyệt.`
                    : "Chưa có đề xuất AI đang chờ duyệt. Hệ thống chỉ đưa ra gợi ý khi có đủ dữ liệu tuyến đường, HOS, ETA và chi phí đã xác thực."
                }
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            ) : (
              suggestions.map((candidate) => (
                <AiDispatchCandidateCard
                  key={candidate.id}
                  approvingCandidateId={selectedCandidate?.id}
                  canApprove={capabilities?.canApprove !== false}
                  canReject={capabilities?.canReject !== false}
                  candidate={candidate}
                  isApproving={isApproving}
                  isExpired={isExpired}
                  isRejecting={isRejecting}
                  onApprove={handleOpenApprove}
                  onReject={handleOpenReject}
                />
              ))
            )}
          </Space>
        )}
      </Card>

      <AiDispatchApproveModal
        candidate={selectedCandidate}
        isApproving={isApproving}
        loadId={loadId}
        onCancel={closeDialogs}
        onConfirm={() => void handleConfirmApprove()}
        open={approveModalOpen}
      />
      <AiDispatchRejectModal
        candidate={selectedCandidate}
        isRejecting={isRejecting}
        onCancel={closeDialogs}
        onConfirm={handleConfirmReject}
        open={rejectModalOpen}
      />
    </div>
  );
};
