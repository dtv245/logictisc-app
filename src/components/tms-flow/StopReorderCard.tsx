/** Thẻ "Đổi thứ tự điểm dừng": trước và sau, áp dụng, hoàn tác. Người bấm mới đổi, app không tự đổi. */
import { Alert, App, Button } from "antd";
import { ArrowRight, Phone } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { useFleetFormat } from "@/hooks/tms-flow/useFleetFormat";
import { useFleetVehicleDetail } from "@/hooks/tms-flow/useFleetVehicleDetail";
import type { useStopReorder } from "@/hooks/tms-flow/useStopReorder";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import { displayValue } from "@/utils/formatters/display";
import { telHref } from "@/utils/formatters/phone";
import type { ReorderProposal } from "@/utils/trips/reorderProposal";
import { formatTripDuration } from "@/utils/trips/tripDisplay";

const Comparison = ({ after, before }: Pick<ReorderProposal, "after" | "before">) => {
  const { t } = useTranslation();
  const { clock, number } = useFleetFormat();
  const km = (meters: number) => `${number(meters / 1000, 1)} km`;
  const duration = (seconds: number) => formatTripDuration(seconds / 60, t);

  const row = (key: string, from: number | null, to: number | null, format: (value: number) => string) => {
    if (from === null || to === null) return null;
    const tone = to < from ? "better" : to > from ? "worse" : "same";
    return (
      <div className="reorder-card__row" key={key}>
        <dt>{t(`fleetMap.reorder.rows.${key}`)}</dt>
        <dd>
          <span className="sr-only">{t("fleetMap.reorder.before")}</span>
          {format(from)}
          <ArrowRight aria-hidden="true" />
          <span className="sr-only">{t("fleetMap.reorder.after")}</span>
          <strong className={`reorder-card__after reorder-card__after--${tone}`}>{format(to)}</strong>
        </dd>
      </div>
    );
  };

  return (
    <dl className="reorder-card__table">
      {row("arrival", Date.parse(before.eta), Date.parse(after.eta), (value) => clock(new Date(value).toISOString()))}
      {row("driving", before.driveSeconds, after.driveSeconds, duration)}
      {row("distance", before.meters, after.meters, km)}
    </dl>
  );
};

interface StopReorderCardProps {
  /** Tuyến mới chỉ nối thẳng các điểm vì chưa lấy được đường bộ. */
  isReference: boolean;
  reorder: ReturnType<typeof useStopReorder>;
  vehicle: FleetVehicle;
}

export const StopReorderCard = ({ isReference, reorder, vehicle }: StopReorderCardProps) => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { arrivalTag, clock, stopName } = useFleetFormat();
  const { phone } = useFleetVehicleDetail(vehicle);
  const cardRef = useRef<HTMLElement>(null);
  const { appliedAt, canUndo, notice, proposal, sending } = reorder;
  const text = (key: string, values?: Record<string, unknown>) => t(`fleetMap.reorder.${key}`, values);
  const arrival = arrivalTag(vehicle);

  // Hai nút vừa bấm đã đổi thành nút khác, giữ con trỏ bàn phím ở lại thẻ.
  const shownAt = useRef(appliedAt);
  useEffect(() => {
    if (appliedAt && appliedAt !== shownAt.current) cardRef.current?.focus({ preventScroll: true });
    shownAt.current = appliedAt;
  }, [appliedAt]);

  const alert = notice ? <Alert closable message={notice} onClose={reorder.clearNotice} showIcon type="warning" /> : null;
  if (!proposal) return alert;

  const number = displayValue(vehicle.trip?.number);
  const apply = async () => {
    if (await reorder.apply()) message.success(text("applied", { number }));
  };
  const undo = async () => {
    if (await reorder.undo()) message.success(text("undone", { number }));
  };
  const title = appliedAt ? text("appliedTitle", { time: clock(new Date(appliedAt).toISOString()) }) : text("title");
  const edge = appliedAt ? "done" : sending ? "sending" : arrival?.tone === "error" ? "late" : "open";

  return (
    <>
      {alert}
      <section
        aria-busy={sending !== undefined}
        aria-label={title}
        className={`panel-card reorder-card reorder-card--${edge}`}
        data-testid="stop-reorder"
        ref={cardRef}
        tabIndex={-1}
      >
        <div className="panel-card__head">
          <StatusTag label={text("tag")} tone="suggestion" />
          {arrival ? <StatusTag {...arrival} /> : null}
        </div>
        <strong>{title}</strong>
        <p>
          {appliedAt
            ? text("notNotified")
            : text("reason", {
                duration: formatTripDuration(proposal.savedMinutes, t),
                from: stopName(proposal.moved.from),
                to: stopName(proposal.moved.to),
              })}
        </p>
        <Comparison after={proposal.after} before={proposal.before} />
        <ul className="plain-list reorder-card__notes">
          <li>{text("computedAt", { time: clock(new Date(reorder.computedAt).toISOString()) })}</li>
          <li>{text("noBanCheck")}</li>
          {proposal.limitations.map((code) => (
            <li key={code}>{t(`loadDetail.eta.limitations.${code}`, { defaultValue: code })}</li>
          ))}
          {isReference ? <li>{t("fleetMap.card.reference")}</li> : null}
        </ul>
        <div className="reorder-card__actions">
          {appliedAt ? (
            <>
              {phone ? <Button href={telHref(phone)} icon={<Phone />} type="primary">{t("fleetMap.card.call")}</Button> : null}
              {canUndo ? <Button loading={sending === "undo"} onClick={() => void undo()}>{text("undo")}</Button> : null}
            </>
          ) : (
            <>
              <Button disabled={sending !== undefined} loading={sending === "apply"} onClick={() => void apply()} type="primary">
                {text(sending ? "applying" : "apply")}
              </Button>
              <Button disabled={sending !== undefined} onClick={reorder.dismiss}>{text("dismiss")}</Button>
            </>
          )}
        </div>
      </section>
    </>
  );
};
