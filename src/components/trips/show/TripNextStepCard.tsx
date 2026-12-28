/** Tiến độ chuyến và một nút duy nhất cho việc kế tiếp. */
import { Alert, Button, Card, Flex, Steps, Typography } from "antd";
import { useTranslation } from "react-i18next";

import type { TripDetailState } from "@/hooks/trips/useTripDetail";
import type { Trip } from "@/types/trips/trip.types";
import { isStatus } from "@/utils/status/statusMatch";
import { formatStopAddress } from "@/utils/trips/tripDisplay";
import { nextStopAction, stopKind, TRIP_PHASES, tripPhase } from "@/utils/trips/tripProgress";

interface TripNextStepCardProps {
  detail: Pick<
    TripDetailState,
    "canExecute" | "isRecording" | "recordStop" | "stops" | "stopsError" | "stopsLoading"
  >;
  /** Bỏ trống khi người dùng không được lập hóa đơn. */
  onCreateInvoice?: () => void;
  trip: Trip;
}

const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase() + text.slice(1);

export const TripNextStepCard = ({ detail, onCreateInvoice, trip }: TripNextStepCardProps) => {
  const { t } = useTranslation();
  const { stops } = detail;
  const invoiceButton = onCreateInvoice ? (
    <Button onClick={onCreateInvoice} type="primary">
      {t("tripDetail.next.createInvoice")}
    </Button>
  ) : null;

  const nextStep = () => {
    if (isStatus(trip.status, "completed")) {
      return (
        <Alert
          className="action-alert"
          action={invoiceButton}
          message={t("tripDetail.next.completed")}
          showIcon
          type="success"
        />
      );
    }
    if (detail.stopsLoading || detail.stopsError) return null;
    if (stops.length === 0) {
      return (
        <Alert
          description={t("tripDetail.next.noStopsHint")}
          message={t("tripDetail.next.noStops")}
          showIcon
          type="info"
        />
      );
    }

    const stop = stops.find((item) => nextStopAction(item));
    const action = stop && nextStopAction(stop);
    if (!stop || !action) {
      return (
        <Alert
          className="action-alert"
          action={invoiceButton}
          description={t("tripDetail.next.allDoneHint")}
          message={t("tripDetail.next.allDone")}
          showIcon
          type="success"
        />
      );
    }

    const label = t(`tripDetail.actions.${stopKind(stop)}.${action}`);
    return (
      <Alert
        className="action-alert"
        action={
          detail.canExecute ? (
            <Button
              data-testid="trip-next-step"
              loading={detail.isRecording}
              onClick={() => void detail.recordStop(action, stop.id)}
              type="primary"
            >
              {label}
            </Button>
          ) : null
        }
        description={t(detail.canExecute ? "tripDetail.next.hint" : "tripDetail.next.noPermission", {
          order: stops.indexOf(stop) + 1,
          place: formatStopAddress(stop) || "—",
        })}
        message={<Typography.Text strong>{t("tripDetail.next.title", { action: lowerFirst(label) })}</Typography.Text>}
        showIcon
        type="info"
      />
    );
  };

  if (isStatus(trip.status, "cancelled")) {
    return <Alert message={t("tripDetail.next.cancelled")} showIcon type="warning" />;
  }

  const phase = tripPhase(trip.status, stops);
  return (
    <Card>
      <Flex gap={24} vertical>
        <Steps
          aria-label={t("tripDetail.phasesLabel")}
          current={TRIP_PHASES.indexOf(phase)}
          items={TRIP_PHASES.map((key) => ({ title: t(`tripDetail.phases.${key}`) }))}
          size="small"
          status={phase === "completed" ? "finish" : "process"}
        />
        {nextStep()}
      </Flex>
    </Card>
  );
};
