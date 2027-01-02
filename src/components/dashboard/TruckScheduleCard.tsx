/** Lịch từng xe trong ngày theo giờ; vạch đỏ là bây giờ, thanh tím nét đứt là chuyến đang được đề xuất. */
import { theme, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useOverviewFormat } from "@/hooks/dashboard/useOverviewFormat";
import type {
  CardState,
  ScheduleBar,
  ScheduleBarKind,
  ScheduleLane,
  TruckSchedule,
} from "@/types/dashboard/overview.types";
import type { StatusTone } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";
import { getTripStatusLabel } from "@/utils/trips/tripDisplay";

const SHOWN_LANES = 7;
const HOUR_STEP = 2;

const BAR_TONES: Record<ScheduleBarKind, StatusTone> = {
  done: "success",
  late: "error",
  planned: "warning",
  running: "processing",
  suggested: "suggestion",
};

interface TruckScheduleCardProps {
  now: number;
  schedule: TruckSchedule;
  state: CardState;
}

export const TruckScheduleCard = ({ now, schedule, state }: TruckScheduleCardProps) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const { duration, time, tons } = useOverviewFormat();
  const text = (key: string, values?: Record<string, unknown>) => t(`overview.schedule.${key}`, values);

  const { from, lanes, to } = schedule;
  const position = (hour: number) => `${((hour - from) / (to - from)) * 100}%`;
  const hours = Array.from({ length: (to - from) / HOUR_STEP + 1 }, (_, index) => from + index * HOUR_STEP);
  const clock = new Date(now);
  const nowHour = clock.getHours() + clock.getMinutes() / 60;

  const barContent = ({ suggestion, trip }: ScheduleBar): { label: string; to: string } => {
    if (suggestion) {
      return {
        label: text("suggested", { number: suggestion.load.number }),
        to: `${routes.tmsFlow.dispatch}?shipment=${encodeURIComponent(suggestion.load.id)}`,
      };
    }
    const late = trip?.situation.lateMinutes ?? null;
    const onTime = trip?.situation.nextEta?.eta ? t("fleetMap.tag.onTime") : getTripStatusLabel(trip?.trip.status, t);
    return {
      label: text("trip", {
        number: trip?.trip.number,
        state: late === null ? onTime : t("fleetMap.tag.late", { duration: duration(late) }),
      }),
      to: recordPath(routes.resources.trips.show, String(trip?.trip.id)),
    };
  };

  const note = ({ bars, hasUntimedTrip, vehicle }: ScheduleLane) => {
    if (vehicle.group === "stopped") {
      return (
        <span className="overview-schedule__stopped">
          {text(vehicle.state === "maintenance" ? "maintenance" : "stopped")}
        </span>
      );
    }
    if (bars.length > 0) return null;
    return <Typography.Text type="secondary">{text(hasUntimedTrip ? "untimed" : "free")}</Typography.Text>;
  };

  return (
    <OverviewCard
      empty={text("empty")}
      extra={lanes.length > 0 ? <Typography.Text type="secondary">{text("now", { time: time(now) })}</Typography.Text> : null}
      isEmpty={lanes.length === 0}
      size="two-thirds"
      state={state}
      title={text("title")}
    >
      <div className="overview-schedule">
        <div className="overview-schedule__grid">
          <div aria-hidden="true" className="overview-schedule__lane overview-schedule__lane--head">
            <span />
            <div>
              {hours.map((hour) => (
                <span key={hour} style={{ insetInlineStart: position(hour) }}>{`${String(hour).padStart(2, "0")}:00`}</span>
              ))}
            </div>
          </div>
          {lanes.slice(0, SHOWN_LANES).map((lane) => {
            const { bars, vehicle } = lane;
            return (
              <div className="overview-schedule__lane" key={vehicle.truck.id}>
                <TwoLineCell
                  main={<strong>{vehicle.plate}</strong>}
                  sub={[vehicle.truck.mainDriverName?.trim().split(" ").pop(), tons(vehicle)].filter(Boolean).join(", ")}
                />
                <div>
                  {note(lane)}
                  {bars.map((bar) => {
                    const { label, to: target } = barContent(bar);
                    const colors = statusColors(BAR_TONES[bar.kind], token);
                    return (
                      <Link
                        className={`overview-schedule__bar overview-schedule__bar--${bar.kind}`}
                        key={bar.key}
                        style={{
                          background: colors.background,
                          borderColor: colors.border,
                          color: colors.text,
                          insetInlineStart: position(bar.start),
                          width: `${((bar.end - bar.start) / (to - from)) * 100}%`,
                        }}
                        title={label}
                        to={target}
                      >
                        {label}
                      </Link>
                    );
                  })}
                  {nowHour >= from && nowHour <= to ? (
                    <span
                      aria-hidden="true"
                      className="overview-schedule__now"
                      style={{ background: token.colorError, insetInlineStart: position(nowHour) }}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {lanes.length > SHOWN_LANES ? (
        <Link to={routes.tmsFlow.liveTracking}>{text("more", { count: lanes.length })}</Link>
      ) : null}
    </OverviewCard>
  );
};
