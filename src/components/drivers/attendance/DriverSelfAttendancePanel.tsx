import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Checkbox, Input, Select, Space, Spin, Tag, Typography, message } from "antd";
import { CoffeeOutlined, PlayCircleOutlined, PoweroffOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/StatusTag";
import { useMyDriverAttendance } from "@/hooks/drivers/useMyDriverAttendance";
import type {
  AttendanceBreakType,
  AttendanceRangePreset,
  AttendanceShiftView,
  DriverAttendanceTimelineView,
} from "@/types/drivers/driver-attendance.types";
import {
  ATTENDANCE_TIME_ZONE,
  formatTimeInZone,
  resolvePresetRange,
  shiftStatusTone,
} from "@/utils/drivers/attendance";
import { ApiHttpError, normalizeHttpError } from "@/utils/httpError";

import { AttendanceAdjustmentModal } from "@/components/drivers/attendance/AttendanceAdjustmentModal";
import { AttendanceRangePicker } from "@/components/drivers/attendance/AttendanceRangePicker";
import { DriverAttendanceTimeline } from "@/components/drivers/attendance/DriverAttendanceTimeline";
import styles from "./attendance.module.css";

const BREAK_TYPES: readonly AttendanceBreakType[] = ["MEAL", "REST", "FUEL", "OTHER"];

const formatElapsedClock = (milliseconds: number): string => {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
};

const requestBrowserLocation = (): Promise<{ latitude: number; longitude: number } | undefined> =>
  new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(undefined);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }),
      () => resolve(undefined),
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 60_000 },
    );
  });

const asShiftView = (value: unknown): AttendanceShiftView | null => {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<AttendanceShiftView>;
  return typeof candidate.status === "string" && typeof candidate.checkInAt === "string"
    ? (candidate as AttendanceShiftView)
    : null;
};

const asTimeline = (value: unknown): DriverAttendanceTimelineView | null => {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<DriverAttendanceTimelineView>;
  return Array.isArray(candidate.shifts) && candidate.summary && typeof candidate.timezone === "string"
    ? (candidate as DriverAttendanceTimelineView)
    : null;
};

export function DriverSelfAttendancePanel() {
  const { t, i18n } = useTranslation();
  const [messageApi, messageContext] = message.useMessage();
  const timezone = ATTENDANCE_TIME_ZONE;
  const [range, setRange] = useState<{ preset: AttendanceRangePreset; from: string; to: string }>(() => ({
    preset: "last7Days",
    ...resolvePresetRange("last7Days", timezone),
  }));
  const [note, setNote] = useState("");
  const [truckId, setTruckId] = useState("");
  const [breakType, setBreakType] = useState<AttendanceBreakType>("MEAL");
  const [geoEnabled, setGeoEnabled] = useState(true);
  const [actionError, setActionError] = useState<unknown>();
  const [adjustmentShift, setAdjustmentShift] = useState<AttendanceShiftView | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const attendance = useMyDriverAttendance({ from: range.from, to: range.to, timezone });
  const activeShift = asShiftView(attendance.currentShift);
  const timelineData = asTimeline(attendance.timeline);

  useEffect(() => {
    if (!activeShift) return undefined;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeShift]);

  const elapsedMs = useMemo(() => {
    if (!activeShift) return 0;
    const started = Date.parse(activeShift.checkInAt);
    return Number.isFinite(started) ? Math.max(0, nowMs - started) : 0;
  }, [activeShift, nowMs]);

  const openBreak = activeShift?.breaks.find((item) => item.open || item.endedAt === null) ?? null;

  const resolveLocation = async () => (geoEnabled ? requestBrowserLocation() : undefined);

  const handleCheckIn = async () => {
    setActionError(undefined);
    try {
      const location = await resolveLocation();
      await attendance.checkIn({
        ...(location ?? {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(truckId.trim() ? { truckId: truckId.trim() } : {}),
        timezone,
      });
      setNote("");
      messageApi.success(t("driverAttendance.self.checkInSuccess"));
    } catch (error) {
      setActionError(error);
    }
  };

  const handleStartBreak = async () => {
    setActionError(undefined);
    try {
      const location = await resolveLocation();
      await attendance.startBreak({
        breakType,
        ...(location ?? {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      messageApi.success(t("driverAttendance.self.startBreakSuccess"));
    } catch (error) {
      setActionError(error);
    }
  };

  const handleEndBreak = async () => {
    setActionError(undefined);
    try {
      await attendance.endBreak();
      messageApi.success(t("driverAttendance.self.endBreakSuccess"));
    } catch (error) {
      setActionError(error);
    }
  };

  const handleCheckOut = async () => {
    setActionError(undefined);
    try {
      const location = await resolveLocation();
      await attendance.checkOut({
        ...(location ?? {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setNote("");
      messageApi.success(t("driverAttendance.self.checkOutSuccess"));
    } catch (error) {
      setActionError(error);
    }
  };

  const currentErrorStatus = attendance.currentError instanceof ApiHttpError
    ? attendance.currentError.statusCode : undefined;

  return (
    <section className={styles.selfCard} data-testid="driver-self-attendance">
      {messageContext}
      <div className={styles.selfHeader}>
        <div>
          <h2 className={styles.selfTitle}>{t("driverAttendance.self.title")}</h2>
          <p className={styles.selfSubtitle}>{t("driverAttendance.self.subtitle")}</p>
        </div>
        <Space wrap>
          {activeShift ? (
            <StatusTag
              label={t(`driverAttendance.status.${activeShift.status}`)}
              tone={shiftStatusTone(activeShift.status)}
            />
          ) : (
            <Tag>{t("driverAttendance.status.OFF_SHIFT")}</Tag>
          )}
        </Space>
      </div>

      {attendance.currentError ? (
        <Alert
          showIcon
          type="error"
          message={currentErrorStatus === 403
            ? t("driverAttendance.errors.forbidden")
            : t("driverAttendance.errors.loadFailed")}
          description={normalizeHttpError(attendance.currentError).message}
        />
      ) : null}

      {attendance.currentLoading && !activeShift ? (
        <Spin aria-label={t("driverAttendance.loading")} />
      ) : activeShift ? (
        <Space direction="vertical" size={4}>
          <Typography.Text type="secondary">{t("driverAttendance.self.elapsed")}</Typography.Text>
          <div className={styles.timer} data-testid="attendance-live-timer">
            {formatElapsedClock(elapsedMs)}
          </div>
          <span className={styles.timerHint}>
            {t("driverAttendance.self.since", {
              time: formatTimeInZone(activeShift.checkInAt, timezone, i18n.language),
            })}
            {activeShift.status === "ON_BREAK" && openBreak
              ? ` · ${t("driverAttendance.self.currentBreak", {
                  time: formatTimeInZone(openBreak.startedAt, timezone, i18n.language),
                })}`
              : ""}
          </span>
        </Space>
      ) : (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>{t("driverAttendance.self.offShift")}</Typography.Text>
          <Typography.Text type="secondary">{t("driverAttendance.self.offShiftHint")}</Typography.Text>
        </Space>
      )}

      <div className={styles.formGrid}>
        {!activeShift ? (
          <div>
            <Typography.Text type="secondary">{t("driverAttendance.self.truckLabel")}</Typography.Text>
            <Input
              allowClear
              aria-label={t("driverAttendance.self.truckLabel")}
              placeholder={t("driverAttendance.self.truckPlaceholder")}
              value={truckId}
              onChange={(event) => setTruckId(event.target.value)}
            />
          </div>
        ) : null}
        {activeShift?.status === "OPEN" ? (
          <div>
            <Typography.Text type="secondary">{t("driverAttendance.self.breakTypeLabel")}</Typography.Text>
            <Select
              aria-label={t("driverAttendance.self.breakTypeLabel")}
              options={BREAK_TYPES.map((value) => ({
                value,
                label: t(`driverAttendance.breakType.${value}`),
              }))}
              style={{ width: "100%" }}
              value={breakType}
              onChange={(value) => setBreakType(value)}
            />
          </div>
        ) : null}
        <div>
          <Typography.Text type="secondary">{t("driverAttendance.self.noteLabel")}</Typography.Text>
          <Input
            allowClear
            aria-label={t("driverAttendance.self.noteLabel")}
            placeholder={t("driverAttendance.self.notePlaceholder")}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>

      <Space direction="vertical" size={4}>
        <Checkbox
          checked={geoEnabled}
          onChange={(event) => setGeoEnabled(event.target.checked)}
        >
          {t("driverAttendance.self.gpsToggle")}
        </Checkbox>
        <span className={styles.muted}>{t("driverAttendance.self.gpsHint")}</span>
      </Space>

      <div className={styles.actionRow}>
        {!activeShift ? (
          <Button
            disabled={attendance.mutating}
            icon={<PlayCircleOutlined />}
            loading={attendance.mutating}
            type="primary"
            onClick={() => void handleCheckIn()}
          >
            {t("driverAttendance.actions.checkIn")}
          </Button>
        ) : null}
        {activeShift?.status === "OPEN" ? (
          <>
            <Button
              disabled={attendance.mutating}
              icon={<CoffeeOutlined />}
              onClick={() => void handleStartBreak()}
            >
              {t("driverAttendance.actions.startBreak")}
            </Button>
            <Button
              danger
              disabled={attendance.mutating}
              icon={<PoweroffOutlined />}
              type="primary"
              onClick={() => void handleCheckOut()}
            >
              {t("driverAttendance.actions.checkOut")}
            </Button>
          </>
        ) : null}
        {activeShift?.status === "ON_BREAK" ? (
          <>
            <Button
              disabled={attendance.mutating}
              icon={<PlayCircleOutlined />}
              type="primary"
              onClick={() => void handleEndBreak()}
            >
              {t("driverAttendance.actions.endBreak")}
            </Button>
            <Button
              danger
              disabled={attendance.mutating}
              onClick={() => void handleCheckOut()}
            >
              {t("driverAttendance.actions.checkOut")}
            </Button>
          </>
        ) : null}
      </div>

      {actionError || attendance.mutationError ? (
        <Alert
          showIcon
          type="error"
          message={t("driverAttendance.errors.mutationFailed")}
          description={normalizeHttpError(actionError ?? attendance.mutationError).message}
        />
      ) : null}

      <div className={styles.toolbar}>
        <div>
          <Typography.Text strong>{t("driverAttendance.self.personalTimeline")}</Typography.Text>
          <p className={styles.muted} style={{ margin: 0 }}>{t("driverAttendance.self.requestAdjustmentHint")}</p>
        </div>
        <AttendanceRangePicker
          from={range.from}
          preset={range.preset}
          timeZone={timezone}
          to={range.to}
          onChange={(next) => setRange(next)}
        />
      </div>

      {attendance.timelineLoading && !timelineData ? (
        <Spin aria-label={t("driverAttendance.loading")} />
      ) : timelineData ? (
        <DriverAttendanceTimeline
          canRequestAdjustment
          processing={attendance.mutating}
          timeline={timelineData}
          onRequestAdjustment={setAdjustmentShift}
        />
      ) : attendance.timelineError ? (
        <Alert
          showIcon
          type="error"
          message={t("driverAttendance.errors.loadFailed")}
          description={normalizeHttpError(attendance.timelineError).message}
        />
      ) : null}

      <AttendanceAdjustmentModal
        loading={attendance.mutating}
        mode="submit"
        open={Boolean(adjustmentShift)}
        shift={adjustmentShift}
        timezone={timezone}
        onCancel={() => setAdjustmentShift(null)}
        onSubmit={async (body) => {
          await attendance.submitAdjustment(body);
          messageApi.success(t("driverAttendance.self.adjustmentSuccess"));
          setAdjustmentShift(null);
        }}
      />
    </section>
  );
}
