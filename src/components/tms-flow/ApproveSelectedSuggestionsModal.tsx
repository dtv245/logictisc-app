import { useCan } from "@refinedev/core";
import { Alert, Button, Modal, Tag } from "antd";
import { useEffect, useRef, useState } from "react";

import {
  PendingSuggestionChangedError,
  useAiDecisionActions,
} from "@/hooks/tms-flow/useAiDecisionActions";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";
import { describeSuggestionMetrics } from "@/utils/tms-flow/presentation";

export interface ApproveSelectedSuggestionsModalProps {
  approvals: readonly TmsApproval[];
  onClose: () => void;
  open: boolean;
}

/** Applies each selected approval through the existing single-decision API. */
export function ApproveSelectedSuggestionsModal({
  approvals,
  onClose,
  open,
}: ApproveSelectedSuggestionsModalProps) {
  const actions = useAiDecisionActions();
  const access = useCan({
    resource: "ai-dispatch",
    action: "AI_DISPATCH_APPROVE",
  });
  const [completed, setCompleted] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const canDecide = Boolean(access.data?.can) && !actions.pending;
  const clearErrorRef = useRef(actions.clearError);

  useEffect(() => {
    clearErrorRef.current = actions.clearError;
  });

  // Parent-controlled closes must reset transient state even when the cancel handler did not run.
  /* eslint-disable react-hooks/set-state-in-effect -- synchronize transient state when the controlled modal closes */
  useEffect(() => {
    if (!open) {
      setCompleted(0);
      setLocalError(null);
      clearErrorRef.current();
    }
  }, [open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const approvalsWithEvidence = approvals.map((approval) => {
    const { suggestion, load, truck } = approval;
    const truckLabel = truck?.licensePlate ?? suggestion.truckNumber ?? truck?.number;
    const driverName = suggestion.driverName
      ?? ([approval.driver?.firstName, approval.driver?.lastName].filter(Boolean).join(" ") || undefined)
      ?? (truck?.mainDriverId === suggestion.driverId ? truck.mainDriverName ?? undefined : undefined);
    const evidenceUnavailable = [suggestion.status, approval.dispatchStatus]
      .some((value) => value?.toLowerCase() === "evidence_unavailable");

    return {
      approval,
      hasEvidence: Boolean(load && truckLabel && driverName && suggestion.decisionId)
        && !evidenceUnavailable,
      truckLabel,
      driverName,
    };
  });
  const eligibleApprovals = approvalsWithEvidence.filter(({ hasEvidence }) => hasEvidence);
  const missingEvidenceCount = approvalsWithEvidence.length - eligibleApprovals.length;

  const handleClose = () => {
    setCompleted(0);
    setLocalError(null);
    actions.clearError();
    onClose();
  };

  const approveSelected = async () => {
    if (!canDecide || eligibleApprovals.length === 0) return;
    setCompleted(0);
    setLocalError(null);
    actions.clearError();
    let successCount = 0;

    for (const { approval } of eligibleApprovals) {
      try {
        await actions.approveIfCurrent({
          decisionId: approval.suggestion.decisionId,
          notes: "Đã xác nhận từ danh sách duyệt AI.",
          suggestion: approval.suggestion,
        });
        successCount += 1;
        setCompleted(successCount);
      } catch (error) {
        if (error instanceof PendingSuggestionChangedError) {
          setLocalError(
            `Đề xuất ${approval.suggestion.decisionId.slice(0, 8)} đã thay đổi trên hệ thống. Đã duyệt ${successCount} trên ${eligibleApprovals.length} đề xuất; lượt duyệt đã dừng. Hãy tải lại danh sách trước khi tiếp tục.`,
          );
          return;
        }
        const detail = error instanceof Error ? error.message : "Lỗi không xác định.";
        setLocalError(
          `Đã áp dụng ${successCount} trên ${eligibleApprovals.length} đề xuất. Dừng tại đề xuất tiếp theo: ${detail}`,
        );
        return;
      }
    }

    handleClose();
  };

  return (
    <Modal
      destroyOnHidden
      footer={[
        <Button disabled={actions.pending} key="cancel" onClick={handleClose}>
          Hủy
        </Button>,
        <Button
          disabled={!canDecide || eligibleApprovals.length === 0}
          key="confirm"
          loading={actions.pending}
          onClick={() => void approveSelected()}
          type="primary"
        >
          Xác nhận gán {eligibleApprovals.length} chuyến
        </Button>,
      ]}
      keyboard={!actions.pending}
      maskClosable={!actions.pending}
      onCancel={() => {
        if (!actions.pending) handleClose();
      }}
      open={open}
      title="Xác nhận đề xuất điều phối AI"
      width={640}
    >
      <div className="tms-stack">
        <Alert
          message="Các đề xuất sẽ được duyệt lần lượt"
          description="Mỗi đề xuất được gửi bằng API duyệt hiện có. Nếu một đề xuất lỗi, các đề xuất đã duyệt trước đó vẫn giữ nguyên và quá trình sẽ dừng lại."
          showIcon
          type="info"
        />
        {missingEvidenceCount > 0 ? (
          <Alert
            description={`${missingEvidenceCount} đề xuất thiếu lô hàng, xe, tài xế hoặc bằng chứng duyệt hợp lệ nên sẽ bị bỏ qua và không gửi API duyệt.`}
            message="Một số đề xuất chưa đủ bằng chứng để duyệt"
            showIcon
            type="warning"
          />
        ) : null}
        {localError ? <Alert message={localError} showIcon type="error" /> : null}
        {!access.isLoading && !access.data?.can ? (
          <Alert message="Bạn không có quyền duyệt điều phối AI." showIcon type="warning" />
        ) : null}
        <div className="tms-bulk-approval-list">
          {approvalsWithEvidence.map(({ approval, hasEvidence, truckLabel, driverName }) => {
            const { suggestion, load } = approval;
            const truckName = truckLabel ?? suggestion.truckId;
            const metrics = describeSuggestionMetrics(suggestion.metrics);

            return (
              <article className="tms-bulk-approval" key={suggestion.decisionId}>
                <div className="tms-bulk-approval__header">
                  <strong>
                    {load
                      ? `#${load.number} · ${load.originCity} → ${load.destinationCity}`
                      : `Đề xuất ${suggestion.decisionId.slice(0, 8)}`}
                  </strong>
                  <Tag color={suggestion.score == null ? undefined : "purple"}>
                    {suggestion.score == null
                      ? "Chưa đủ dữ liệu đánh giá"
                      : `Điểm ${Number(suggestion.score).toFixed(1)}`}
                  </Tag>
                  {!hasEvidence ? <Tag color="orange">Bỏ qua · thiếu bằng chứng</Tag> : null}
                </div>
                <div className="tms-muted">
                  Xe {truckName}{driverName ? ` · Tài xế ${driverName}` : ""} · {suggestion.rank == null ? "Chưa xếp hạng" : `Hạng #${suggestion.rank}`}
                </div>
                <p>{suggestion.reasoning}</p>
                {metrics.length > 0 ? (
                  <div className="tms-row">
                    {metrics.map((metric) => (
                      <span className="tms-kpi__hint" key={metric}>{metric}</span>
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
        {completed > 0 && localError ? (
          <p aria-live="polite" className="tms-muted">
            Đã duyệt thành công {completed} đề xuất trước khi dừng.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
