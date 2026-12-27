/** Ca quên chấm giờ ra, đứng đầu màn Chấm công: ghi theo giờ kết thúc chuyến cuối hoặc nhập giờ khác. */
import { Alert, Button, Space } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ShiftAction } from "@/components/drivers/attendance/ShiftActionDialog";
import type { ForgottenShift } from "@/hooks/drivers/useForgottenShifts";
import { useShiftText } from "@/hooks/drivers/useShiftText";
import { useTruckTrips } from "@/hooks/trucks/useTruckTrips";
import { lastTripOfShift } from "@/utils/drivers/shiftState";

const VISIBLE_COUNT = 3;

interface ForgottenShiftAlertProps extends ForgottenShift {
  canEdit: boolean;
  onAction: (action: ShiftAction) => void;
}

const ForgottenShiftAlert = ({ canEdit, driverId, driverName, onAction, shift }: ForgottenShiftAlertProps) => {
  const { t } = useTranslation();
  const { day, time } = useShiftText();
  const { trips } = useTruckTrips(shift.truckId ?? undefined);
  const lastTrip = lastTripOfShift(trips, shift.checkInAt);
  const text = (key: string, values?: Record<string, string>) => t(`driverAttendance.forgotten.${key}`, values);

  const openForm = (suggestion?: ShiftAction["suggestion"]) => onAction({ driverId, kind: "form", shift, suggestion });
  const tripText = lastTrip && { number: String(lastTrip.number), time: time(lastTrip.completedAt) };

  return (
    <Alert
      action={canEdit ? (
        <Space wrap>
          {tripText ? (
            <Button
              onClick={() => openForm({ checkOutAt: lastTrip.completedAt, reason: text("reason", tripText) })}
              type="primary"
            >
              {text("useTrip", tripText)}
            </Button>
          ) : null}
          <Button onClick={() => openForm()} type={tripText ? "default" : "primary"}>
            {text(tripText ? "otherTime" : "enterTime")}
          </Button>
        </Space>
      ) : null}
      className="action-alert"
      description={[
        text("detail", { day: day(shift.workDate), name: driverName, time: time(shift.checkInAt) }),
        tripText ? text("lastTrip", tripText) : null,
      ].filter(Boolean).join(" ")}
      message={text("title")}
      showIcon
      type="warning"
    />
  );
};

interface ForgottenShiftAlertsProps extends Pick<ForgottenShiftAlertProps, "canEdit" | "onAction"> {
  items: readonly ForgottenShift[];
}

export const ForgottenShiftAlerts = ({ items, ...actions }: ForgottenShiftAlertsProps) => {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const shown = isExpanded ? items : items.slice(0, VISIBLE_COUNT);
  return (
    <>
      {shown.map((item) => <ForgottenShiftAlert key={item.shift.id} {...item} {...actions} />)}
      {shown.length < items.length ? (
        <div>
          <Button onClick={() => setIsExpanded(true)}>
            {t("driverAttendance.forgotten.more", { count: items.length - shown.length })}
          </Button>
        </div>
      ) : null}
    </>
  );
};
