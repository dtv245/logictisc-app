/** Nhật ký chuyến: chỉ các giờ đến và giờ rời đã ghi nhận ở từng điểm, mới nhất đứng đầu. */
import { Typography } from "antd";
import { useTranslation } from "react-i18next";

import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import type { TripStopExecution } from "@/types/trips/trips.types";

export const TripLogCard = ({ stops }: { stops: readonly TripStopExecution[] }) => {
  const { t } = useTranslation();
  const { clock, stopName, stopPlace } = useFleetFormat();
  const entries = stops
    .flatMap((stop) =>
      (["arrived", "departed"] as const).flatMap((event) => {
        const at = event === "arrived" ? stop.arrivedAt : stop.departedAt;
        return at ? [{ at, event, key: `${stop.id}-${event}`, name: stopPlace(stop) || stopName(stop) }] : [];
      }))
    .sort((left, right) => right.at.localeCompare(left.at));

  return (
    <section className="panel-card" data-testid="trip-log">
      <strong>{t("fleetMap.log.title")}</strong>
      {entries.length > 0 ? (
        <ol className="plain-list panel-log">
          {entries.map(({ at, event, key, name }) => (
            <li key={key}>
              <time dateTime={at}>{clock(at)}</time>
              <span>{t(`fleetMap.log.${event}`, { name })}</span>
            </li>
          ))}
        </ol>
      ) : (
        <Typography.Text type="secondary">{t("fleetMap.log.empty")}</Typography.Text>
      )}
    </section>
  );
};
