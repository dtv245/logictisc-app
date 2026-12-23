import { Button } from "antd";
import { useTranslation } from "react-i18next";

import { DispatchDecisionList } from "@/components/tms-flow/DispatchDecisionList";
import { DispatchQueueAlerts } from "@/components/tms-flow/DispatchQueueAlerts";
import { DispatchQueuePanel } from "@/components/tms-flow/DispatchQueuePanel";
import { FlowPanel } from "@/components/ui/FlowPanel";
import type { useDispatchApprovals } from "@/hooks/tms-flow/useDispatchApprovals";
import type { useDispatchQueue } from "@/hooks/tms-flow/useDispatchQueue";
import type { DispatchSelectionState } from "@/hooks/tms-flow/useDispatchSelection";
import type { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import type { TmsApproval, TmsQueueFilter, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";

interface DispatchQueueColumnProps {
  approvalsOnly: boolean;
  workspace: ReturnType<typeof useTmsWorkspace>;
  queueState: ReturnType<typeof useDispatchQueue>;
  approvalState: ReturnType<typeof useDispatchApprovals>;
  selection: DispatchSelectionState;
  selected: TmsShipmentView | undefined;
  selectedDecision: TmsApproval | undefined;
  /** Lô vừa xử lý xong, để hiện nút quay lại. */
  lastCompletedShipment: TmsShipmentView | null;
  filter: TmsQueueFilter;
  invalidFilter: boolean;
  query: string;
  onBulkReview: () => void;
  onClearFilters: () => void;
  onFilterChange: (value: TmsQueueFilter) => void;
  /** Ghi một tham số URL; giá trị rỗng thì xóa tham số đó. */
  onParamChange: (key: string, value: string | undefined) => void;
  onReturnToCompleted: () => void;
  onSelectShipment: (id: string) => void;
}

/** Cột trái của Điều phối: cảnh báo, rồi hàng chờ lô hoặc danh sách đề xuất AI. */
export const DispatchQueueColumn = ({
  approvalsOnly,
  workspace,
  queueState,
  approvalState,
  selection,
  selected,
  selectedDecision,
  lastCompletedShipment,
  filter,
  invalidFilter,
  query,
  onBulkReview,
  onClearFilters,
  onFilterChange,
  onParamChange,
  onReturnToCompleted,
  onSelectShipment,
}: DispatchQueueColumnProps) => {
  const { t } = useTranslation();
  const {
    approvals,
    approvalsError,
    pending,
    riskError,
    riskLoads,
    statuses,
    trucks,
    trucksError,
    unassignedError,
    unassignedLoads,
  } = workspace;
  const {
    activeCollection,
    counts,
    handleQueueScroll,
    handleQueueWheel,
    hasNextLoadsPage,
    isFetchingNextLoadsPage,
    loadMoreShipments,
    queue,
  } = queueState;
  const { allSelected, isDecisionSelected, selectedApprovals, toggleAll, toggleDecision } =
    approvalState;

  return (
    <div className="map-shell__flow-content">
          <DispatchQueueAlerts
            approvalsError={approvalsError}
            approvalsOnly={approvalsOnly}
            collection={activeCollection}
            filter={filter}
            invalidFilter={invalidFilter}
            onClearFilters={onClearFilters}
            onRetryApprovals={() => {
    void pending.refetch();
    void statuses.refetch();
            }}
            onRetryRisk={() => void riskLoads?.refetch()}
            onRetryTrucks={() => void trucks.refetch()}
            onRetryUnassigned={() => void unassignedLoads?.refetch()}
            onReturnToCompleted={onReturnToCompleted}
            refreshFailed={Boolean(workspace.refreshFailed)}
            riskError={riskError}
            selection={selection}
            showReturnToCompleted={Boolean(lastCompletedShipment && selected?.id !== lastCompletedShipment.id)}
            trucksError={trucksError}
            unassignedError={unassignedError}
          />

            <FlowPanel
    action={approvalsOnly ? (
      <Button
        disabled={selectedApprovals.length === 0}
        onClick={onBulkReview}
        size="small"
        type="primary"
      >
        Duyệt {selectedApprovals.length} đề xuất
      </Button>
    ) : null}
    subtitle={approvalsOnly
      ? undefined
      : `${queue.length.toLocaleString("vi-VN")} lô trong danh sách`}
    testId={approvalsOnly ? "approvals-list" : "dispatch-queue"}
    title={approvalsOnly ? t("tmsDispatch.approval.queueTitle") : t("tmsDispatch.queue.title")}
            >
    {approvalsOnly ? (
      <DispatchDecisionList
        allSelected={allSelected}
        approvals={approvals}
        focusedDecisionId={selectedDecision?.suggestion.decisionId}
        isDecisionSelected={isDecisionSelected}
        onOpenDecision={(decisionId) => onParamChange("decision", decisionId)}
        onToggleAll={toggleAll}
        onToggleDecision={toggleDecision}
        selectedCount={selectedApprovals.length}
      />
    ) : (
      <DispatchQueuePanel
        counts={counts}
        filter={filter}
        hasNextPage={hasNextLoadsPage}
        isFetchingNextPage={isFetchingNextLoadsPage}
        loadedCount={activeCollection?.items.length}
        onFilterChange={onFilterChange}
        onLoadMore={loadMoreShipments}
        onQueryChange={(value) => onParamChange("q", value)}
        onScroll={handleQueueScroll}
        onSelectShipment={onSelectShipment}
        onWheel={handleQueueWheel}
        query={query}
        queue={queue}
        selectedShipmentId={selected?.id}
        totalItems={activeCollection?.totalItems}
      />
    )}
            </FlowPanel>
    </div>
  );
};
