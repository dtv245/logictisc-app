/** Tab "Xếp xe": chọn đơn, xem lộ trình, chọn xe rồi duyệt để đơn vào chuyến. */
import { Alert, App, Col, Row } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { DispatchChecksCard } from "@/components/tms-flow/DispatchChecksCard";
import { DispatchLoadPicker } from "@/components/tms-flow/DispatchLoadPicker";
import { DispatchNotWaiting } from "@/components/tms-flow/DispatchNotWaiting";
import { DispatchReasonCard } from "@/components/tms-flow/DispatchReasonCard";
import { DispatchRouteCard } from "@/components/tms-flow/DispatchRouteCard";
import { DispatchTruckPicker } from "@/components/tms-flow/DispatchTruckPicker";
import { RejectSuggestionModal } from "@/components/tms-flow/RejectSuggestionModal";
import { loadShowPath } from "@/constants/routes";
import { PendingSuggestionChangedError } from "@/hooks/tms-flow/useAiDecisionActions";
import { useDispatchOrders } from "@/hooks/tms-flow/useDispatchOrders";
import { useDispatchPermissions, useDispatchSuggestion } from "@/hooks/tms-flow/useDispatchSuggestion";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

/** Câu của backend mở đầu bằng "Revalidation thất bại:", thừa với người dùng. */
const cleanReason = (message: string) => message.replace(/^Revalidation thất bại:\s*/u, "");

export function DispatchBoard() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const permissions = useDispatchPermissions();
  const queue = useDispatchOrders({ canViewSuggestions: permissions.canView });
  const order = queue.selected;
  const dispatch = useDispatchSuggestion(order, {
    canView: permissions.canView,
    requestedDecisionId: queue.decisionId,
  });
  const [approveError, setApproveError] = useState<{ loadId: string; text: string }>();
  const [isRejecting, setIsRejecting] = useState(false);
  const { actions, selected } = dispatch;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.${key}`, values);
  const errorText = (error: unknown) => cleanReason(apiErrorText(error, t, text("approveError.unknown")));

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

  const showDetails = order && !order.isLocked && (selected || dispatch.excluded.length > 0);

  return (
    <div className="resource-list-page" data-testid="dispatch-board">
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
      <Row className="dispatch-steps" gutter={[16, 16]}>
        <Col lg={8} xs={24}>
          <DispatchLoadPicker
            canRun={permissions.canRun}
            isAiOff={dispatch.isAiOff}
            isRunning={dispatch.run.isLoading}
            onRun={(instructions) => void run(instructions)}
            queue={queue}
          />
        </Col>
        <Col lg={8} xs={24}>
          <DispatchRouteCard load={order?.load} suggestion={selected} />
        </Col>
        <Col lg={8} xs={24}>
          <DispatchTruckPicker
            canApprove={permissions.canApprove}
            canView={permissions.canView}
            dispatch={dispatch}
            isLoading={permissions.isLoading || queue.isLoading || dispatch.run.isLoading}
            isSuggestionsError={Boolean(queue.pendingError)}
            onApprove={() => void approve()}
            onReject={() => setIsRejecting(true)}
            onRetry={queue.refetch}
            order={order}
          />
        </Col>
      </Row>
      {showDetails ? (
        <Row gutter={[16, 16]}>
          <Col lg={selected ? 15 : 24} xs={24}>
            <DispatchReasonCard dispatch={dispatch} load={order.load} />
          </Col>
          {selected ? (
            <Col lg={9} xs={24}>
              <DispatchChecksCard checks={dispatch.checks} />
            </Col>
          ) : null}
        </Row>
      ) : null}
      <RejectSuggestionModal
        isSaving={actions.pending}
        onClose={() => setIsRejecting(false)}
        onSubmit={(reason) => void reject(reason)}
        open={isRejecting && selected !== undefined}
        truckNumber={selected?.truckNumber ?? ""}
      />
    </div>
  );
}
