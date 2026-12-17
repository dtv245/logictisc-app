import { useEffect, useState } from "react";
import { Button, Empty, Popover, Space, Tag, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/StatusTag";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import type {
  AttendanceAdjustmentView,
  AttendanceShiftView,
  DriverAttendanceTimelineView,
} from "@/types/drivers/driver-attendance.types";
import {
  adjustmentStatusTone,
  buildShiftTimelineSegments,
  formatDateTimeInZone,
  formatTimeInZone,
  shiftStatusTone,
} from "@/utils/drivers/attendance";

import styles from "./attendance.module.css";
import { formatDurationMinutes } from "@/utils/duration";

export interface DriverAttendanceTimelineProps {
  timeline: DriverAttendanceTimelineView;
  canManage?: boolean;
  canRequestAdjustment?: boolean;
  processing?: boolean;
  onEditShift?: (shift: AttendanceShiftView) => void;
  onVoidShift?: (shift: AttendanceShiftView) => void;
  onReviewAdjustment?: (adjustment: AttendanceAdjustmentView) => void;
  onRequestAdjustment?: (shift: AttendanceShiftView) => void;
}

const AXIS_TICKS = ["00:00", "06:00", "12:00", "18:00", "24:00"] as const;
const GRID_POSITIONS = [25, 50, 75] as const;

const hasCoordinate = (value: number | string | null | undefined): boolean =>
  value !== null && value !== undefined && value !== "";

const isActiveStatus = (status: AttendanceShiftView["status"]): boolean =>
  status === "OPEN" || status === "ON_BREAK";

export function DriverAttendanceTimeline({
  timeline,
  canManage = false,
  canRequestAdjustment = false,
  processing = false,
  onEditShift,
  onVoidShift,
  onReviewAdjustment,
  onRequestAdjustment,
}: DriverAttendanceTimelineProps) {
  const { t, i18n } = useTranslation();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const hasActiveShift = timeline.shifts.some((shift) => isActiveStatus(shift.status));

  useEffect(() => {
    if (!hasActiveShift) return undefined;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [hasActiveShift]);

  const now = new Date(nowMs);
  const nowIso = now.toISOString();

  const formatCoordinates = (latitude: AttendanceShiftView["checkInLatitude"], longitude: AttendanceShiftView["checkInLongitude"]): string => {
    if (!hasCoordinate(latitude) || !hasCoordinate(longitude)) return "—";
    return `${latitude}, ${longitude}`;
  };

  const renderShiftDetails = (shift: AttendanceShiftView) => {
    const pendingAdjustments = shift.adjustments.filter((item) => item.status === "PENDING");
    return (
      <div className={styles.popoverContent}>
        <div className={styles.popoverHeader}>
          <span>{t("driverAttendance.timeline.shiftLabel", { date: formatDateOnly(shift.workDate, { locale: i18n.language }) })}</span>
          <StatusTag label={t(`driverAttendance.status.${shift.status}`)} tone={shiftStatusTone(shift.status)} />
          {shift.isAdjusted ? <Tag color="blue">{t("driverAttendance.timeline.adjustedYes")}</Tag> : null}
          {isActiveStatus(shift.status) ? <Tag color="green">{t("driverAttendance.timeline.legendLive")}</Tag> : null}
        </div>

        <div className={styles.detailGrid}>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.checkIn")}</span>
          <span className={styles.detailValue}>{formatDateTimeInZone(shift.checkInAt, timeline.timezone, i18n.language)}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.checkOut")}</span>
          <span className={styles.detailValue}>
            {shift.checkOutAt
              ? formatDateTimeInZone(shift.checkOutAt, timeline.timezone, i18n.language)
              : t("driverAttendance.timeline.openNow")}
          </span>
          {shift.elapsedMinutes !== null ? (
            <>
              <span className={styles.detailLabel}>{t("driverAttendance.timeline.elapsed")}</span>
              <span className={styles.detailValue}>{formatDurationMinutes(shift.elapsedMinutes, i18n.language)}</span>
            </>
          ) : null}
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.duration")}</span>
          <span className={styles.detailValue}>
            {formatDurationMinutes(shift.netWorkMinutes, i18n.language)}
            {" · "}
            {t("driverAttendance.timeline.overtime")}: {formatDurationMinutes(shift.overtimeMinutes, i18n.language)}
          </span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.breaks")}</span>
          <span className={styles.detailValue}>{formatDurationMinutes(shift.breakMinutes, i18n.language)}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.source")}</span>
          <span className={styles.detailValue}>{t(`driverAttendance.source.${shift.source}`)}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.location")}</span>
          <span className={styles.detailValue}>{shift.checkInLocation || shift.checkOutLocation || "—"}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.gps")}</span>
          <span className={styles.detailValue}>
            {formatCoordinates(
              shift.checkInLatitude ?? shift.checkOutLatitude,
              shift.checkInLongitude ?? shift.checkOutLongitude,
            )}
          </span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.truck")}</span>
          <span className={styles.detailValue}>{shift.truckNumber || shift.truckId || "—"}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.trip")}</span>
          <span className={styles.detailValue}>{shift.tripId || "—"}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.note")}</span>
          <span className={styles.detailValue}>{shift.checkInNote || shift.checkOutNote || "—"}</span>
          <span className={styles.detailLabel}>{t("driverAttendance.timeline.version")}</span>
          <span className={styles.detailValue}>{shift.version}</span>
        </div>

        <div>
          <p className={styles.sectionTitle}>{t("driverAttendance.timeline.breaksTitle")}</p>
          {shift.breaks.length === 0 ? (
            <Typography.Text type="secondary" className={styles.muted}>
              {t("driverAttendance.timeline.noBreaks")}
            </Typography.Text>
          ) : (
            <ul className={styles.miniList}>
              {shift.breaks.map((item) => (
                <li key={item.id}>
                  {t(`driverAttendance.breakType.${item.breakType}`)}
                  {": "}
                  {formatTimeInZone(item.startedAt, timeline.timezone, i18n.language)}
                  {" – "}
                  {item.endedAt
                    ? formatTimeInZone(item.endedAt, timeline.timezone, i18n.language)
                    : t("driverAttendance.timeline.openNow")}
                  {" · "}
                  {formatDurationMinutes(item.durationMinutes, i18n.language)}
                  {item.note ? ` · ${item.note}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className={styles.sectionTitle}>{t("driverAttendance.timeline.adjustmentsTitle")}</p>
          {shift.adjustments.length === 0 ? (
            <Typography.Text type="secondary" className={styles.muted}>
              {t("driverAttendance.timeline.adjustedNo")}
            </Typography.Text>
          ) : (
            <Space direction="vertical" size={6} style={{ width: "100%" }}>
              {shift.adjustments.map((adjustment) => (
                <div key={adjustment.id}>
                  <Space wrap size={6}>
                    <Tag>{t(`driverAttendance.adjustmentType.${adjustment.requestType}`)}</Tag>
                    <StatusTag
                      label={t(`driverAttendance.adjustmentStatus.${adjustment.status}`)}
                      tone={adjustmentStatusTone(adjustment.status)}
                    />
                    <span className={styles.muted}>
                      {formatDateTimeInZone(adjustment.requestedAt, timeline.timezone, i18n.language)}
                    </span>
                  </Space>
                  <div className={styles.detailValue} style={{ fontSize: 12 }}>
                    {adjustment.reason}
                    {adjustment.reviewNote ? ` · ${adjustment.reviewNote}` : ""}
                  </div>
                  {canManage && adjustment.status === "PENDING" ? (
                    <Button
                      size="small"
                      type="link"
                      disabled={processing}
                      onClick={() => onReviewAdjustment?.(adjustment)}
                    >
                      {t("driverAttendance.timeline.reviewAdjustment")}
                    </Button>
                  ) : null}
                </div>
              ))}
            </Space>
          )}
        </div>

        {canManage && pendingAdjustments.length === 0 ? (
          <Space wrap size={6}>
            {shift.status === "COMPLETED" ? (
              <Button
                size="small"
                disabled={processing}
                onClick={() => onEditShift?.(shift)}
              >
                {t("driverAttendance.actions.editShift")}
              </Button>
            ) : null}
            {shift.status !== "VOIDED" ? (
              <Button
                size="small"
                danger
                disabled={processing}
                onClick={() => onVoidShift?.(shift)}
              >
                {t("driverAttendance.actions.voidShift")}
              </Button>
            ) : null}
          </Space>
        ) : null}
      </div>
    );
  };

  if (timeline.shifts.length === 0) {
    return (
      <div className={styles.timelineCard}>
        <Empty
          description={
            <Space direction="vertical" size={2}>
              <Typography.Text strong>{t("driverAttendance.timeline.noShifts")}</Typography.Text>
              <Typography.Text type="secondary" className={styles.muted}>
                {t("driverAttendance.timeline.noShiftsHint")}
              </Typography.Text>
            </Space>
          }
        />
      </div>
    );
  }

  return (
    <div className={styles.timelineCard} data-testid="driver-attendance-timeline">
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={`${styles.dot} ${styles.dotRegular}`} aria-hidden="true" />
          {t("driverAttendance.timeline.legendRegular")}
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.dot} ${styles.dotBreak}`} aria-hidden="true" />
          {t("driverAttendance.timeline.legendBreak")}
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.dot} ${styles.dotOvertime}`} aria-hidden="true" />
          {t("driverAttendance.timeline.legendOvertime")}
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.dot} ${styles.dotAdjusted}`} aria-hidden="true" />
          {t("driverAttendance.timeline.legendAdjusted")}
        </span>
        {hasActiveShift ? (
          <span className={styles.legendItem}>
            <Tag color="green" style={{ margin: 0 }}>{t("driverAttendance.timeline.legendLive")}</Tag>
          </span>
        ) : null}
      </div>

      <div className={styles.axisRow} aria-hidden="true">
        <span>{t("driverAttendance.timeline.date")}</span>
        <div className={styles.axisLabels}>
          {AXIS_TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
      </div>

      <div className={styles.timelineRows}>
        {timeline.shifts.map((shift) => {
          const segments = buildShiftTimelineSegments(shift, timeline.timezone, now);
          const active = isActiveStatus(shift.status);
          const pendingCount = shift.adjustments.filter((item) => item.status === "PENDING").length;
          const rangeEnd = shift.checkOutAt ?? nowIso;
          return (
            <div className={styles.row} key={shift.id} data-testid={`attendance-shift-row-${shift.id}`}>
              <div className={styles.rowMeta}>
                <div className={styles.rowDate}>
                  <span>{formatDateOnly(shift.workDate, { locale: i18n.language })}</span>
                  <StatusTag
                    label={t(`driverAttendance.status.${shift.status}`)}
                    tone={shiftStatusTone(shift.status)}
                  />
                  {shift.isAdjusted ? <Tag color="blue">{t("driverAttendance.timeline.adjustedYes")}</Tag> : null}
                  {pendingCount > 0 ? (
                    <Tag color="orange">{t("driverAttendance.overview.pendingBadge", { count: pendingCount })}</Tag>
                  ) : null}
                </div>
                <span className={styles.rowTimes}>
                  {formatTimeInZone(shift.checkInAt, timeline.timezone, i18n.language)}
                  {" – "}
                  {shift.checkOutAt
                    ? formatTimeInZone(shift.checkOutAt, timeline.timezone, i18n.language)
                    : t("driverAttendance.timeline.openNow")}
                </span>
                <span className={styles.rowNumbers}>
                  {t("driverAttendance.summary.netWork")}: {formatDurationMinutes(shift.netWorkMinutes, i18n.language)}
                  {" · "}
                  {t("driverAttendance.summary.breakTime")}: {formatDurationMinutes(shift.breakMinutes, i18n.language)}
                  {shift.overtimeMinutes > 0 ? (
                    <>
                      {" · "}
                      {t("driverAttendance.summary.overtime")}: {formatDurationMinutes(shift.overtimeMinutes, i18n.language)}
                    </>
                  ) : null}
                </span>
              </div>

              <div className={styles.trackArea}>
                <div className={styles.track}>
                  {GRID_POSITIONS.map((position) => (
                    <span
                      key={position}
                      className={styles.gridLine}
                      style={{ left: `${position}%` }}
                      aria-hidden="true"
                    />
                  ))}
                  {segments.map((segment) => {
                    const kindLabel =
                      segment.kind === "break"
                        ? t("driverAttendance.timeline.breaks")
                        : segment.kind === "overtime"
                          ? t("driverAttendance.timeline.overtime")
                          : t("driverAttendance.timeline.work");
                    const width = ((segment.endMinute - segment.startMinute) / 1440) * 100;
                    const left = (segment.startMinute / 1440) * 100;
                    return (
                      <Popover
                        key={segment.key}
                        content={renderShiftDetails(shift)}
                        trigger={["hover", "click"]}
                        styles={{ body: { maxWidth: 420 } }}
                      >
                        <button
                          aria-label={`${t("driverAttendance.timeline.shiftLabel", {
                            date: formatDateOnly(shift.workDate, { locale: i18n.language }),
                          })} · ${kindLabel} · ${formatTimeInZone(shift.checkInAt, timeline.timezone, i18n.language)} – ${formatTimeInZone(rangeEnd, timeline.timezone, i18n.language)}`}
                          className={[
                            styles.segment,
                            segment.kind === "break"
                              ? styles.segmentBreak
                              : segment.kind === "overtime"
                                ? styles.segmentOvertime
                                : styles.segmentWork,
                            active && segment.kind !== "break" ? styles.livePulse : "",
                          ].join(" ").trim()}
                          style={{ left: `${left}%`, width: `${width}%` }}
                          type="button"
                        />
                      </Popover>
                    );
                  })}
                </div>

                <div className={styles.rowActions}>
                  {canManage && shift.status === "COMPLETED" && onEditShift ? (
                    <Button size="small" disabled={processing} onClick={() => onEditShift(shift)}>
                      {t("driverAttendance.actions.editShift")}
                    </Button>
                  ) : null}
                  {canManage && shift.status !== "VOIDED" && onVoidShift ? (
                    <Button size="small" danger disabled={processing} onClick={() => onVoidShift(shift)}>
                      {t("driverAttendance.actions.voidShift")}
                    </Button>
                  ) : null}
                  {canRequestAdjustment && shift.status === "COMPLETED" && onRequestAdjustment ? (
                    <Button size="small" disabled={processing} onClick={() => onRequestAdjustment(shift)}>
                      {t("driverAttendance.actions.requestAdjustment")}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
