/** Các xe app chấm điểm cho đơn đang chọn, hoặc lý do vì sao chưa có xe nào. */
import { Alert, Button, Empty, Flex, Progress, Radio, Skeleton, Typography } from "antd";
import type { ReactNode } from "react";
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
import { loadWeightKg } from "@/utils/tms-flow/dispatchChecks";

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
  const body = [
    capacity ? t("fleetMap.list.tons", { tons: number(capacity / 1000, 1) }) : null,
    truck ? t(`fleetMap.truckTypes.${truck.type.toUpperCase()}`, { defaultValue: "" }) : null,
  ].filter(Boolean).join(" ");

  return (
    <Radio value={suggestion.decisionId}>
      <span className="choice-card__head">
        <span className="choice-card__names">
          <Typography.Text strong>{suggestion.truckNumber ?? truck?.number}</Typography.Text>
          {body ? <span className="choice-card__facts">{body}</span> : null}
        </span>
        {suggestion.score == null ? null : (
          <span className="choice-card__score">
            <strong>{number(Number(suggestion.score), 1)}</strong> {text("points")}
          </span>
        )}
      </span>
      <span className="choice-card__head">
        <span>{suggestion.driverName}</span>
        {suggestion.rank ? (
          <StatusTag label={text("rank", { rank: suggestion.rank })} tone={suggestion.rank === 1 ? "success" : "neutral"} />
        ) : null}
      </span>
      {percent === null ? null : (
        <span className="choice-card__capacity">
          <Progress
            aria-label={text("loadRatio", { percent })}
            percent={percent}
            showInfo={false}
            size="small"
            status={percent > 100 ? "exception" : "normal"}
          />
          <span className={percent > 100 ? "choice-card__over" : undefined}>
            {text("loadOnTruck", { capacity: number(capacity ?? 0), percent, weight: number(weight ?? 0) })}
          </span>
        </span>
      )}
      <span className="choice-card__facts">
        {[
          deadheadMiles == null ? null : text("deadhead", { km: number(milesToKm(deadheadMiles)) }),
          hosRemainingHours == null ? null : text("driving", { hours: number(hosRemainingHours, 1) }),
        ].filter(Boolean).join(", ")}
      </span>
    </Radio>
  );
};

interface DispatchTruckPickerProps {
  canView: boolean;
  dispatch: ReturnType<typeof useDispatchSuggestion>;
  isLoading: boolean;
  isSuggestionsError: boolean;
  onRetry: () => void;
  order?: DispatchOrder;
}

export function DispatchTruckPicker({
  canView,
  dispatch,
  isLoading,
  isSuggestionsError,
  onRetry,
  order,
}: DispatchTruckPickerProps) {
  const { t } = useTranslation();
  const { selected, suggestions, truckOf } = dispatch;
  const text = (key: string, values?: Record<string, unknown>) => t(`dispatchBoard.trucks.${key}`, values);

  const empty = (message: string, hint?: string, action?: ReactNode) => (
    <Empty
      className="side-panel__empty"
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
      <Radio.Group
        aria-label={text("title")}
        className="choice-list"
        name="dispatch-truck"
        onChange={(event) => dispatch.choose(event.target.value)}
        value={selected.decisionId}
      >
        <ul className="plain-list">
          {suggestions.map((suggestion) => (
            <li className="choice-card" key={suggestion.decisionId}>
              <TruckOption load={order.load} suggestion={suggestion} truck={truckOf(suggestion.truckId)} />
            </li>
          ))}
        </ul>
      </Radio.Group>
    );
  };

  return <div data-testid="dispatch-trucks">{content()}</div>;
}
