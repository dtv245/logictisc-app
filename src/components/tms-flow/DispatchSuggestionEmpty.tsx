import { useCan } from "@refinedev/core";
import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Spin } from "antd";
import { useState } from "react";

import { tmsKeys } from "@/api/tms-flow/tmsFlow.api";
import { LoadAiGapPanel } from "@/components/loads/ai/LoadAiGapPanel";
import { useLoadAiDispatch } from "@/hooks/ai/useLoadAiDispatch";
import { describeTmsError } from "@/utils/tms-flow/presentation";

export function DispatchSuggestionEmpty({ loadId }: { loadId: string }) {
  const queryClient = useQueryClient();
  const access = useCan({ resource: "ai-dispatch", action: "AI_DISPATCH_RUN" });
  const dispatch = useLoadAiDispatch({ loadId });
  const [runError, setRunError] = useState<string | null>(null);
  const [runSummary, setRunSummary] = useState<string | null>(null);

  const handleRun = async () => {
    setRunError(null);
    setRunSummary(null);
    try {
      const result = await dispatch.runDispatch();
      setRunSummary(result.summary || ((result.suggestions?.length ?? 0) > 0
        ? "Đã tạo gợi ý. Đang tải danh sách chờ duyệt."
        : "Lượt chạy chưa tạo được gợi ý chọn xe."));
      await queryClient.invalidateQueries({ queryKey: tmsKeys.all });
    } catch (error) {
      setRunError(describeTmsError(error));
    }
  };

  if (dispatch.isLoading) return <Spin size="small" />;

  if (dispatch.isError) {
    return <Alert message="Không tải được trạng thái gợi ý chọn xe" description={describeTmsError(dispatch.error)} showIcon type="warning" />;
  }

  const cannotGenerate = dispatch.dispatchState === "assigned" || dispatch.dispatchState === "blocked_by_gap";
  const canRerun = dispatch.dispatchState !== "evidence_unavailable" || dispatch.capabilities.canRerun;

  return (
    <div className="tms-stack">
      <p className="tms-empty">Lô hàng này chưa có gợi ý chọn xe đang chờ duyệt.</p>
      {dispatch.dispatchState === "blocked_by_gap" ? (
        <>
          <Alert message="Lô hàng còn thiếu dữ liệu bắt buộc để tạo gợi ý." showIcon type="warning" />
          <LoadAiGapPanel compact loadId={loadId} />
        </>
      ) : null}
      {dispatch.dispatchState === "assigned" ? (
        <Alert message="Lô hàng đã được gán xe." showIcon type="info" />
      ) : null}
      {dispatch.dispatchState === "evidence_unavailable" && dispatch.latestRunSummary ? (
        <Alert message="Chưa đủ bằng chứng điều phối" description={dispatch.latestRunSummary} showIcon type="warning" />
      ) : null}
      {runSummary ? <Alert message={runSummary} showIcon type="info" /> : null}
      {runError ? <Alert message={runError} role="alert" showIcon type="error" /> : null}
      {!cannotGenerate && canRerun ? (
        <Button
          disabled={access.data?.can !== true}
          loading={dispatch.isRunning}
          onClick={() => void handleRun()}
          type="primary"
        >
          Tạo gợi ý chọn xe
        </Button>
      ) : null}
    </div>
  );
}
