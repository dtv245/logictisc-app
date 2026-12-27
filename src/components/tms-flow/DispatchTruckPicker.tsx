/** Bước 3 của Điều phối: chọn xe trong danh sách app chấm điểm, duyệt hoặc nói vì sao không dùng. */
import { Alert, Button, Card, Checkbox, Empty, Flex, Progress, Radio, Skeleton, Typography } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LinkButton } from "@/components/ui/LinkButton";
import { StatusTag } from "@/components/ui/StatusTag";
import { loadShowPath } from "@/constants/routes";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import type { DispatchOrder } from "@/hooks/tms-flow/useDispatchOrders";
import type { useDispatchSuggestion } from "@/hooks/tms-flow/useDispatchSuggestion";
import type { Load } from "@/types/loads/load.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { milesToKm } from "@/utils/loads/loadUnits";
import { isTruckBlocked, loadWeightKg } from "@/utils/tms-flow/dispatchChecks";

interface TruckOptionProps {
  load: Load;
  suggestion: TmsAiSuggestion;
  truck?: TruckResponse;
}

const TruckOption = ({ load, suggestion, truck }: TruckOptionProps) => {
  const { t } = useTranslation();
  const { number } = useLoadFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.trucks.${key}`, values);
  const weight = loadWeightKg(load);
  const capacity = truck?.vehicleCapacity;
  const percent = weight && capacity ? Math.round((weight / capacity) * 100) : null;
  const { deadheadMiles, hosRemainingHours } = suggestion.metrics ?? {};
  const isFirst = suggestion.rank === 1;

  return (
    <Radio className="dispatch-truck" value={suggestion.decisionId}>
      <Flex align="center" gap={8} justify="space-between" wrap>
        <Flex align="center" gap={8} wrap>
          <Typography.Text strong>{suggestion.truckNumber ?? truck?.number}</Typography.Text>
          {suggestion.rank ? (
            <StatusTag label={text("rank", { rank: suggestion.rank })} tone={isFirst ? "suggestion" : "neutral"} />
          ) : null}
        </Flex>
        {suggestion.score == null ? null : (
          <Typography.Text strong>{text("score", { score: number(Number(suggestion.score), 1) })}</Typography.Text>
        )}
      </Flex>
      <Typography.Text className="dispatch-truck__line" type="secondary">
        {[suggestion.driverName, capacity ? text("capacity", { kg: number(capacity) }) : null].filter(Boolean).join(", ")}
      </Typography.Text>
      {percent === null ? null : (
        <Progress
          aria-label={text("loadRatio", { percent })}
          percent={percent}
          format={() => `${percent}%`}
          size="small"
          status={percent > 100 ? "exception" : "normal"}
        />
      )}
      <Typography.Text className="dispatch-truck__line" type="secondary">
        {[
          deadheadMiles == null ? null : text("deadhead", { km: number(milesToKm(deadheadMiles)) }),
          hosRemainingHours == null ? null : text("driving", { hours: number(hosRemainingHours, 1) }),
        ].filter(Boolean).join(", ")}
      </Typography.Text>
    </Radio>
  );
};

interface DispatchTruckPickerProps {
  canApprove: boolean;
  canView: boolean;
  dispatch: ReturnType<typeof useDispatchSuggestion>;
  isLoading: boolean;
  isSuggestionsError: boolean;
  onApprove: () => void;
  onReject: () => void;
  onRetry: () => void;
  order?: DispatchOrder;
}

export function DispatchTruckPicker({
  canApprove,
  canView,
  dispatch,
  isLoading,
  isSuggestionsError,
  onApprove,
  onReject,
  onRetry,
  order,
}: DispatchTruckPickerProps) {
  const { t } = useTranslation();
  const format = useLoadFormat();
  // Đọc cảnh báo của xe nào thì chỉ tính cho xe đó.
  const [readFor, setReadFor] = useState<string>();
  const { actions, checks, selected, suggestions, truckOf } = dispatch;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.trucks.${key}`, values);

  const warnings = checks.filter(({ state }) => state === "warning").length;
  const isBlocked = order !== undefined && selected !== undefined && isTruckBlocked(order.load, truckOf(selected.truckId));
  // Không duyệt một đề xuất mà người bấm không đọc được là xe nào, tài xế nào.
  const isIncomplete = selected !== undefined && !(selected.truckNumber && selected.driverName);
  const isUnread = warnings > 0 && readFor !== selected?.decisionId;

  const empty = (message: string, hint?: string, action?: ReactNode) => (
    <Empty
      className="dispatch-empty"
      description={
        <Flex gap={4} vertical>
          <span>{message}</span>
          {hint ? <Typography.Text type="secondary">{hint}</Typography.Text> : null}
        </Flex>
      }
      image={Empty.PRESENTED_IMAGE_SIMPLE}
    >
      {action}
    </Empty>
  );

  const content = () => {
    if (!canView) return empty(text("forbidden"));
    if (isLoading) return <Skeleton active paragraph={{ rows: 6 }} title={false} />;
    if (isSuggestionsError) {
      return (
        <Alert
          action={<Button onClick={onRetry} size="small">{t("actions.retry")}</Button>}
          message={text("error")}
          showIcon
          type="error"
        />
      );
    }
    if (!order) return empty(text("choose"));
    if (order.isLocked) return empty(text("locked"));
    if (!selected) {
      const manual = <LinkButton to={loadShowPath(order.load.id, "dispatch")}>{text("manual")}</LinkButton>;
      if (dispatch.isAiOff) return empty(t("dispatchBoard.run.off"), undefined, manual);
      return dispatch.hasRun
        ? empty(text("notFound"), text("notFoundHint"), manual)
        : empty(text("none"), text("noneHint"));
    }

    return (
      <Flex gap={12} vertical>
        <Radio.Group
          aria-label={text("title")}
          className="dispatch-trucks"
          name="dispatch-truck"
          onChange={(event) => dispatch.choose(event.target.value)}
          value={selected.decisionId}
        >
          {suggestions.map((suggestion) => (
            <TruckOption key={suggestion.decisionId} load={order.load} suggestion={suggestion} truck={truckOf(suggestion.truckId)} />
          ))}
        </Radio.Group>
        {canApprove ? (
          <>
            {isIncomplete ? <Alert message={text("incomplete")} showIcon type="warning" /> : null}
            {warnings > 0 && !isBlocked ? (
              <Checkbox
                checked={!isUnread}
                data-testid="dispatch-read-warnings"
                onChange={(event) => setReadFor(event.target.checked ? selected.decisionId : undefined)}
              >
                {text("acknowledge", { count: warnings })}
              </Checkbox>
            ) : null}
            <Button
              block
              data-testid="suggestion-approve"
              disabled={isBlocked || isIncomplete || isUnread}
              loading={actions.pending}
              onClick={onApprove}
              size="large"
              type="primary"
            >
              {text("approve")}
            </Button>
            <Button block data-testid="suggestion-reject" disabled={actions.pending || isIncomplete} onClick={onReject}>
              {text("reject")}
            </Button>
            <Typography.Text type="secondary">{text("approveHint")}</Typography.Text>
          </>
        ) : (
          <Typography.Text type="secondary">{text("approveForbidden")}</Typography.Text>
        )}
      </Flex>
    );
  };

  return (
    <Card
      className="dispatch-card"
      data-testid="dispatch-trucks"
      extra={
        order ? (
          <Typography.Text type="secondary">
            {[format.weight(order.load), format.volume(order.load)].filter(Boolean).join(", ")}
          </Typography.Text>
        ) : null
      }
      title={text("title")}
    >
      {content()}
    </Card>
  );
}
