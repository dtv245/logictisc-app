/** Khung vàng trên cùng: chuyến chạy lệch kế hoạch từ 10%, hoặc lý do quyết toán bị trả về kiểm tra. */
import { Alert, Button } from "antd";
import { useTranslation } from "react-i18next";

import type { UseSettlementActionsResult } from "@/hooks/settlements/useSettlementActions";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import { useSettlementTripNames } from "@/hooks/settlements/useSettlementTripNames";
import type { SettlementTrip } from "@/hooks/settlements/useSettlementTrips";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { isSettlementOpen } from "@/utils/settlements/settlementRows";

interface SettlementCheckAlertProps {
  actions: UseSettlementActionsResult;
  /** Mở hộp thoại trả về kiểm tra, điền sẵn lý do. */
  onRequireCheck: (reason: string) => void;
  settlement: DriverSettlementView;
  trips: readonly SettlementTrip[];
}

export const SettlementCheckAlert = ({ actions, onRequireCheck, settlement, trips }: SettlementCheckAlertProps) => {
  const { t } = useTranslation();
  const { km, percent } = useSettlementText();
  const nameOf = useSettlementTripNames();
  const text = (key: string, values?: Record<string, unknown>) => t(`driverSettlements.${key}`, values);

  if (settlement.status === "VALIDATION_REQUIRED") {
    return (
      <Alert
        action={actions.canExecute("resolveValidation") ? (
          <Button
            loading={actions.pending}
            onClick={() => void actions.execute({ action: "resolveValidation" }).catch(() => undefined)}
            type="primary"
          >
            {text("check.done")}
          </Button>
        ) : null}
        className="action-alert"
        description={settlement.validationReason}
        message={text("check.title")}
        showIcon
        type="warning"
      />
    );
  }

  const gaps = trips.flatMap((trip, index) => {
    if (!trip.gap) return [];
    const { actualMiles, plannedMiles, share } = trip.gap;
    const { name } = nameOf(trip, index);
    return [{
      key: trip.tripId,
      message: text(share > 0 ? "gap.more" : "gap.less", {
        km: km(Math.abs(actualMiles - plannedMiles)),
        percent: percent(Math.abs(share)),
        trip: name,
      }),
      paidMiles: trip.paidMiles ?? 0,
      reason: text("gap.reason", { actual: km(actualMiles), planned: km(plannedMiles), trip: name }),
    }];
  });
  if (gaps.length === 0 || !isSettlementOpen(settlement.status)) return null;

  return (
    <Alert
      action={actions.canExecute("requireValidation") ? (
        <Button onClick={() => onRequireCheck(gaps.map(({ reason }) => reason).join(" "))}>{text("gap.mark")}</Button>
      ) : null}
      className="action-alert"
      description={gaps.length === 1 ? text("gap.paid", { km: km(gaps[0].paidMiles) }) : text("gap.ask")}
      message={gaps.map(({ key, message }) => <div key={key}>{message}</div>)}
      showIcon
      type="warning"
    />
  );
};
