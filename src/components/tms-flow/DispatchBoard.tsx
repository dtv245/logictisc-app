/** Tab Hàng chờ và Chờ duyệt: chọn đơn, xem tuyến, chọn xe rồi duyệt để đơn vào chuyến. */
import { Alert, App } from "antd";
import { Truck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { DispatchChecksCard } from "@/components/tms-flow/DispatchChecksCard";
import { DispatchDecision } from "@/components/tms-flow/DispatchDecision";
import { DispatchExcludedCard } from "@/components/tms-flow/DispatchExcludedCard";
import { DispatchLoadPicker } from "@/components/tms-flow/DispatchLoadPicker";
import { DispatchMap } from "@/components/tms-flow/DispatchMap";
import { DispatchNotWaiting } from "@/components/tms-flow/DispatchNotWaiting";
import { DispatchProgress } from "@/components/tms-flow/DispatchProgress";
import { DispatchReasonCard } from "@/components/tms-flow/DispatchReasonCard";
import { DispatchRunForm } from "@/components/tms-flow/DispatchRunForm";
import { DispatchTruckPicker } from "@/components/tms-flow/DispatchTruckPicker";
import { WorkspaceMap } from "@/components/tms-flow/DispatchWorkspace";
import { RejectSuggestionModal } from "@/components/tms-flow/RejectSuggestionModal";
import { SidePanel } from "@/components/tms-flow/SidePanel";
import { useWorkspaceUpdatedAt } from "@/components/tms-flow/WorkspaceContext";
import { loadShowPath } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { PendingSuggestionChangedError } from "@/hooks/tms-flow/useAiDecisionActions";
import { useDispatchOrders } from "@/hooks/tms-flow/useDispatchOrders";
import { useDispatchRoute } from "@/hooks/tms-flow/useDispatchRoute";
import { useDispatchPermissions, useDispatchSuggestion } from "@/hooks/tms-flow/useDispatchSuggestion";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

/** Câu của backend mở đầu bằng "Revalidation thất bại:", thừa với người dùng. */
const cleanReason = (message: string) => message.replace(/^Revalidation thất bại:\s*/u, "");

export function DispatchBoard({ isPending }: { isPending: boolean }) {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { number } = useLoadFormat();
  const navigate = useNavigate();
  const permissions = useDispatchPermissions();
  const queue = useDispatchOrders({ canViewSuggestions: permissions.canView, onlySuggested: isPending });
  const order = queue.selected;
  const dispatch = useDispatchSuggestion(order, {
    canView: permissions.canView,
    requestedDecisionId: queue.decisionId,
  });
  const route = useDispatchRoute(order?.load);
  const [approveError, setApproveError] = useState<{ loadId: string; text: string }>();
  const [isRejecting, setIsRejecting] = useState(false);
  const { actions, excluded, selected } = dispatch;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.${key}`, values);
  const errorText = (error: unknown) => cleanReason(apiErrorText(error, t, text("approveError.unknown")));
  useWorkspaceUpdatedAt(queue.loadedAt);

  const run = async (instructions: string) => {
    if (!order) return;
    setApproveError(undefined);
    try {
      const { suggestions } = await dispatch.run.mutateAsync(instructions);
      if (suggestions?.length) {
        message.success(text("run.done", { count: suggestions.length, number: order.load.number }));
      }
    } catch (error) {
      message.error(`${text("run.failed")} ${errorText(error)}`);
    }
  };

  const approve = async () => {
    if (!order || !selected) return;
    setApproveError(undefined);
    try {
      const { tripId } = await actions.approveIfCurrent({ decisionId: selected.decisionId, suggestion: selected });
      message.success(text("trucks.approved", { number: order.load.number, truck: selected.truckNumber }));
      navigate(tripId ? buildTmsUrl("tripShow", { tripId }) : loadShowPath(order.load.id));
    } catch (error) {
      setApproveError({
        loadId: order.load.id,
        text: error instanceof PendingSuggestionChangedError ? text("approveError.changed") : errorText(error),
      });
      // Backend đã đánh dấu đề xuất hỏng, đọc lại để xe kế tiếp lên thay.
      queue.refetch();
    }
  };

  const reject = async (reason: string) => {
    if (!selected) return;
    try {
      await actions.reject({ decisionId: selected.decisionId, reason });
      message.success(text("reject.saved"));
      setIsRejecting(false);
    } catch (error) {
      message.error(`${text("reject.failed")} ${errorText(error)}`);
    }
  };

  const isLoading = permissions.isLoading || queue.isLoading || dispatch.run.isLoading;
  /** Chỉ nói về đề xuất khi danh sách xe đang hiện ra. */
  const isReady = permissions.canView && !isLoading && !queue.pendingError && order && !order.isLocked;
  const shown = isReady ? selected : undefined;
  const margin = shown?.metrics?.expectedMarginRatio;

  return (
    <>
      <DispatchLoadPicker isPending={isPending} queue={queue} />
      <SidePanel
        badge={shown ? dispatch.suggestions.length : undefined}
        count={shown ? text("trucks.count", { count: dispatch.suggestions.length }) : undefined}
        footer={shown && order ? (
          <DispatchDecision
            canApprove={permissions.canApprove}
            dispatch={dispatch}
            load={order.load}
            onApprove={() => void approve()}
            onReject={() => setIsRejecting(true)}
            selected={shown}
          />
        ) : null}
        icon={<Truck />}
        side="detail"
        title={text("trucks.title")}
      >
        {dispatch.isDryRun ? <Alert message={text("dryRun")} showIcon type="info" /> : null}
        {queue.notWaiting ? <DispatchNotWaiting {...queue.notWaiting} /> : null}
        {approveError && approveError.loadId === order?.load.id ? (
          <Alert
            closable
            data-testid="dispatch-approve-error"
            description={text("approveError.body")}
            message={`${text("approveError.title")}: ${approveError.text}`}
            onClose={() => setApproveError(undefined)}
            showIcon
            type="error"
          />
        ) : null}
        {shown ? <DispatchReasonCard session={dispatch.session} suggestion={shown} /> : null}
        <DispatchTruckPicker
          canView={permissions.canView || permissions.isLoading}
          dispatch={dispatch}
          isLoading={isLoading}
          isSuggestionsError={Boolean(queue.pendingError)}
          onRetry={queue.refetch}
          order={order}
        />
        {margin == null ? null : (
          <div className="panel-card panel-card__head">
            <span>{text("trucks.margin")}</span>
            <strong>{number(margin * 100, 1)}%</strong>
          </div>
        )}
        {shown ? <DispatchChecksCard checks={dispatch.checks} /> : null}
        {isReady && excluded.length > 0 ? <DispatchExcludedCard excluded={excluded} isOpen={!shown} /> : null}
        <DispatchRunForm
          canRun={permissions.canRun}
          isAiOff={dispatch.isAiOff}
          isRunning={dispatch.run.isLoading}
          onRun={(instructions) => void run(instructions)}
          order={order}
        />
      </SidePanel>
      {order ? <DispatchProgress load={order.load} route={route} suggestion={shown} /> : null}
      <WorkspaceMap>
        <DispatchMap dispatch={dispatch} load={order?.load} route={route} />
      </WorkspaceMap>
      <RejectSuggestionModal
        isSaving={actions.pending}
        onClose={() => setIsRejecting(false)}
        onSubmit={(reason) => void reject(reason)}
        open={isRejecting && selected !== undefined}
        truckNumber={selected?.truckNumber ?? ""}
      />
    </>
  );
}
