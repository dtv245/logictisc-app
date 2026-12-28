/** Nhãn trạng thái của đơn và tối đa một cảnh báo: trễ, thiếu thông tin, hoặc sắp tới giờ lấy. */
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { useMinuteClock } from "@/hooks/ui/useMinuteClock";
import type { Load } from "@/types/loads/load.types";
import type { StatusTone } from "@/types/status.types";
import { loadAlert, shortDuration, type LoadAlert } from "@/utils/loads/loadListRow";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { statusTone } from "@/utils/status/statusTone";

const ALERT_TONES: Record<LoadAlert["kind"], StatusTone> = {
  pickupLate: "error",
  deliveryLate: "error",
  missingInfo: "warning",
  pickupSoon: "urgent",
};

interface LoadStatusTagsProps {
  hasBlockingGaps: boolean;
  load: Load;
}

export const LoadStatusTags = ({ hasBlockingGaps, load }: LoadStatusTagsProps) => {
  const { t } = useTranslation();
  const alert = loadAlert(load, hasBlockingGaps, useMinuteClock());
  const duration = alert && "minutes" in alert ? shortDuration(alert.minutes) : null;

  return (
    <>
      <StatusTag label={loadStatusLabel(load.status, t)} tone={statusTone(load.status, "loads")} />
      {alert ? (
        <StatusTag
          label={t(`loadList.alerts.${alert.kind}`, {
            duration: duration ? t(`loadList.duration.${duration.key}`, duration.values) : "",
          })}
          tone={ALERT_TONES[alert.kind]}
        />
      ) : null}
    </>
  );
};
