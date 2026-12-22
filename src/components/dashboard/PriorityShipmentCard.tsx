import React, { memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import truckReference from "@/assets/dashboard/priority-truck.png";
import { Button, Space } from "antd";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Truck,
  User,
} from "lucide-react";
import { OpsCard } from "@/components/dashboard/primitives/Card";
import { CardSkeleton, OpsErrorState } from "@/components/dashboard/primitives/DashboardStates";
import "./PriorityShipmentCard.scss";
import type { PriorityShipmentViewModel, ShipmentCardLocale } from "@/types/dashboard/priority-shipment.types";
import { createLocaleLabels, resolveSupportedLocale } from "@/locales";

export interface PriorityShipmentCardProps {
  shipments?: readonly PriorityShipmentViewModel[];
  isLoading?: boolean;
  isUnavailable?: boolean;
  error?: string;
  onRetry?: () => void;
  onSelectShipment?: (shipmentId: string) => void;
  locale?: ShipmentCardLocale;
  className?: string;
}

const priorityLabelKeys = [
  "title",
  "unavailableHint",
  "window",
  "eta",
  "detour",
  "noDetour",
  "route",
  "driver",
  "speed",
  "reefer",
  "fuel",
  "load",
  "pallets",
  "set",
  "previous",
  "next",
  "truckAlt",
  "riskCount",
  "late",
  "ahead",
  "onTime",
  "etaPrefix",
  "viewDetail",
] as const;

const AgentOrbIcon: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    aria-hidden="true"
    className="ops-priority-orb"
    fill="none"
    height={size}
    viewBox="0 0 24 24"
    width={size}
  >
    <circle cx="12" cy="12" fill="#12131a" r="12" />
    <circle
      cx="12"
      cy="12"
      r="6.2"
      stroke="url(#ops-priority-orb-ring)"
      strokeWidth="2.4"
    />
    <circle cx="15.8" cy="8.2" fill="#facc15" r="1.4" />
    <defs>
      <linearGradient id="ops-priority-orb-ring" x1="5" x2="19" y1="6" y2="18">
        <stop offset="0%" stopColor="#a78bfa" />
        <stop offset="55%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
  </svg>
);

const clampPercent = (value: number): number => Math.max(0, Math.min(100, value));

export const PriorityShipmentCard: React.FC<PriorityShipmentCardProps> = memo(({
  shipments = [],
  isLoading = false,
  isUnavailable = false,
  error,
  onRetry,
  onSelectShipment,
  locale,
  className = "",
}) => {
  const { i18n } = useTranslation();
  const activeLocale = resolveSupportedLocale(locale ?? i18n.resolvedLanguage);
  const fixedT = useMemo(() => i18n.getFixedT(activeLocale), [i18n, activeLocale]);
  const text = useMemo(
    () => createLocaleLabels(fixedT, "dashboard.opsView.panels.priority", priorityLabelKeys),
    [fixedT],
  );
  const list = shipments;
  const [currentIndex, setCurrentIndex] = useState(0);

  const safeIndex = list.length > 0 ? Math.min(currentIndex, list.length - 1) : 0;
  const currentShipment = list[safeIndex];

  if (isLoading) {
    return (
      <OpsCard className={`ops-priority-shipment-card ${className}`.trim()}>
        <div className="ops-priority-state" role="status" aria-busy="true">
          <CardSkeleton lines={2} />
        </div>
      </OpsCard>
    );
  }

  if (error) {
    return (
      <OpsCard className={`ops-priority-shipment-card ${className}`.trim()}>
        <div className="ops-priority-state" role="alert">
          <OpsErrorState message={error} onRetry={onRetry} />
        </div>
      </OpsCard>
    );
  }

  if (isUnavailable || !currentShipment) {
    return (
      <OpsCard className={`ops-priority-shipment-card ${className}`.trim()}>
        <div className="ops-priority-empty-state" role="status">
          <strong>{text.title}</strong>
          <span>{text.unavailableHint}</span>
        </div>
      </OpsCard>
    );
  }

  const handlePrev = () => {
    setCurrentIndex(safeIndex > 0 ? safeIndex - 1 : list.length - 1);
  };

  const handleNext = () => {
    setCurrentIndex(safeIndex < list.length - 1 ? safeIndex + 1 : 0);
  };

  const metaParts = [
    currentShipment.reference,
    currentShipment.customer,
    currentShipment.cargo?.pallets !== undefined
      ? `${currentShipment.cargo.pallets} ${text.pallets}`
      : undefined,
    !currentShipment.driver?.name && currentShipment.vehicleLabel
      ? currentShipment.vehicleLabel
      : undefined,
  ].filter(Boolean);

  const driverSubline = [
    currentShipment.vehicleLabel,
    currentShipment.driver?.dutyLabel,
  ]
    .filter(Boolean)
    .join(" · ");

  const hasDriver = Boolean(currentShipment.driver?.name);
  const hasSpeed = currentShipment.speed !== undefined;
  const hasFuel =
    currentShipment.fuel?.percent !== undefined || currentShipment.fuel?.range !== undefined;
  const hasReefer = currentShipment.reefer !== undefined;
  const hasCargo =
    currentShipment.cargo?.pallets !== undefined ||
    currentShipment.cargo?.weight !== undefined;

  const stops = currentShipment.stops ?? [];
  const completedCount = stops.filter((stop) => stop.completed).length;
  const derivedProgress =
    currentShipment.progressPercent !== undefined
      ? clampPercent(currentShipment.progressPercent)
      : stops.length > 1
        ? clampPercent((completedCount / (stops.length - 1)) * 100)
        : 0;

  const congestion = currentShipment.congestion;
  const congestionStart = congestion ? clampPercent(congestion.startPercent) : null;
  const congestionEnd = congestion ? clampPercent(congestion.endPercent) : null;
  const hasCongestion =
    congestionStart !== null && congestionEnd !== null && congestionEnd > congestionStart;

  const detourArcLeft = hasCongestion ? Math.max(0, congestionStart - 5) : 40;
  const detourArcWidth = hasCongestion
    ? Math.min(100 - detourArcLeft, congestionEnd - congestionStart + 16)
    : 24;

  const riskTone = currentShipment.status?.tone ?? "warning";
  const isEtaLate = Boolean(currentShipment.delayMinutes && currentShipment.delayMinutes > 0);
  const hasDetourEta = Boolean(currentShipment.detour?.eta);

  return (
    <OpsCard
      aria-labelledby="ops-priority-heading"
      className={`ops-priority-shipment-card ${className}`.trim()}
      role="region"
    >
      {/* 1. Header: Trái (Agent Pill + Tuyến + Tag + Meta) | Phải (Window / ETA / Detour) */}
      <div className="ops-priority-header">
        <div className="ops-priority-header__left">
          <div className="ops-priority-section-row">
            {currentShipment.agent?.label ? (
              <div className="ops-priority-agent-banner">
                <AgentOrbIcon size={18} />
                <span className="ops-priority-agent-banner__label">
                  {currentShipment.agent.label}
                </span>
                {currentShipment.agent.timeLabel ? (
                  <span className="ops-priority-agent-banner__time">
                    · {currentShipment.agent.timeLabel}
                  </span>
                ) : null}
              </div>
            ) : (
              <span className="ops-priority-section-label">{text.title}</span>
            )}
          </div>

          <div className="ops-priority-header__title-row">
            <h2 id="ops-priority-heading" className="ops-priority-header__title">
              <span>{currentShipment.origin}</span>
              <span aria-hidden="true" className="ops-priority-header__arrow"> → </span>
              <span>{currentShipment.destination}</span>
            </h2>
            {currentShipment.status ? (
              <span className={`ops-priority-risk ops-priority-risk--${riskTone}`}>
                <AlertTriangle aria-hidden="true" size={11} strokeWidth={2.4} />
                <span>{currentShipment.status.label}</span>
              </span>
            ) : null}
          </div>

          <div className="ops-priority-header__meta-row">
            <span className="ops-priority-header__meta">{metaParts.join(" · ")}</span>

            {(list.length > 1 || onSelectShipment) ? (
              <div className="ops-priority-header__utilities">
                {list.length > 1 ? (
                  <div className="ops-priority-header__switcher">
                    <span className="ops-priority-header__switcher-text">
                      {fixedT("dashboard.opsView.panels.priority.riskCount", {
                        shown: safeIndex + 1,
                        total: list.length,
                      })}
                    </span>
                    <Space size={2}>
                      <Button
                        aria-label={text.previous}
                        className="ops-priority-switcher-btn"
                        icon={<ChevronLeft size={13} />}
                        onClick={handlePrev}
                        size="small"
                      />
                      <Button
                        aria-label={text.next}
                        className="ops-priority-switcher-btn"
                        icon={<ChevronRight size={13} />}
                        onClick={handleNext}
                        size="small"
                      />
                    </Space>
                  </div>
                ) : null}

                {onSelectShipment ? (
                  <Button
                    className="ops-priority-header__detail"
                    data-testid="priority-shipment-detail"
                    onClick={() => onSelectShipment(currentShipment.id)}
                    size="small"
                    type="link"
                  >
                    {text.viewDetail}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="ops-priority-time-stats">
          <div className="ops-priority-time-stat">
            <span className="ops-priority-time-stat__label">{text.window}</span>
            <strong className="ops-priority-time-stat__value">
              {currentShipment.deliveryWindow || currentShipment.scheduledDelivery || "—"}
            </strong>
          </div>

          <div className="ops-priority-time-stat">
            <span className="ops-priority-time-stat__label">{text.eta}</span>
            <strong
              className={`ops-priority-time-stat__value${isEtaLate ? " is-late" : ""}`}
            >
              {currentShipment.eta || "—"}
            </strong>
            {currentShipment.delayMinutes !== undefined ? (
              <small
                className={`ops-priority-time-stat__sub${isEtaLate ? " is-late" : ""}`}
              >
                {currentShipment.delayMinutes > 0 ? "+" : ""}
                {currentShipment.delayMinutes}{" "}
                {currentShipment.delayMinutes > 0
                  ? text.late
                  : currentShipment.delayMinutes < 0
                    ? text.ahead
                    : text.onTime}
              </small>
            ) : null}
          </div>

          <div className="ops-priority-time-stat">
            <span className="ops-priority-time-stat__label">{text.detour}</span>
            <strong
              className={`ops-priority-time-stat__value${hasDetourEta ? " is-ai" : ""}`}
            >
              {currentShipment.detour?.eta || "—"}
            </strong>
            <small
              className={`ops-priority-time-stat__sub${hasDetourEta ? " is-ai" : ""}`}
            >
              {currentShipment.detour?.insideWindow
                ? text.onTime
                : currentShipment.detour?.label || text.noDetour}
            </small>
          </div>
        </div>
      </div>

      {/* 2. Sân khấu xe tải + Đường nối SVG + 5 thẻ Telemetry nổi */}
      <div className="ops-priority-truck-stage">
        <div className="ops-priority-truck-stage__visual">
          <img
            alt={text.truckAlt}
            className="ops-priority-truck-image"
            decoding="async"
            height={240}
            loading="eager"
            src={truckReference}
            width={480}
          />
        </div>

        {(hasSpeed || hasFuel || hasReefer || hasCargo) ? (
          <svg
            aria-hidden="true"
            className="ops-priority-truck-stage__connectors"
            preserveAspectRatio="none"
            viewBox="0 0 1000 280"
          >
            {hasSpeed ? (
              <g>
                <line stroke="#6638f0" strokeOpacity="0.45" strokeWidth="1.4" x1="215" x2="296" y1="136" y2="152" />
                <circle cx="296" cy="152" fill="#6638f0" fillOpacity="0.22" r="9.5" />
                <circle cx="296" cy="152" fill="#6638f0" r="4.5" stroke="#ffffff" strokeWidth="2" />
              </g>
            ) : null}
            {hasFuel ? (
              <g>
                <line stroke="#d4d4d8" strokeWidth="1.4" x1="196" x2="446" y1="214" y2="214" />
                <circle cx="446" cy="214" fill="#18181b" r="4.5" stroke="#ffffff" strokeWidth="2" />
              </g>
            ) : null}
            {hasReefer ? (
              <g>
                <line stroke="#d4d4d8" strokeWidth="1.4" x1="518" x2="762" y1="74" y2="74" />
                <circle cx="518" cy="74" fill="#18181b" r="4.5" stroke="#ffffff" strokeWidth="2" />
              </g>
            ) : null}
            {hasCargo ? (
              <g>
                <line stroke="#d4d4d8" strokeWidth="1.4" x1="612" x2="762" y1="176" y2="176" />
                <circle cx="612" cy="176" fill="#18181b" r="4.5" stroke="#ffffff" strokeWidth="2" />
              </g>
            ) : null}
          </svg>
        ) : null}

        <div className="ops-priority-truck-stage__telemetry">
          {hasDriver ? (
            <div className="ops-telemetry-callout ops-telemetry-callout--driver">
              <div className="ops-telemetry-callout__driver-row">
                <span className="ops-telemetry-callout__avatar" aria-hidden="true">
                  {currentShipment.driver?.avatarUrl ? (
                    <img alt="" src={currentShipment.driver.avatarUrl} />
                  ) : (
                    <User size={15} />
                  )}
                </span>
                <div className="ops-telemetry-callout__driver-text">
                  <span className="ops-telemetry-callout__value">
                    {currentShipment.driver?.name}
                  </span>
                  {driverSubline ? (
                    <span className="ops-telemetry-callout__sub">{driverSubline}</span>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {hasSpeed && currentShipment.speed ? (
            <div className="ops-telemetry-callout ops-telemetry-callout--speed">
              <span className="ops-telemetry-callout__label">{text.speed}</span>
              <span className="ops-telemetry-callout__value ops-telemetry-callout__value--accent">
                {currentShipment.speed.value} {currentShipment.speed.unit}
                {currentShipment.speed.changePercent !== undefined ? (
                  <>
                    {" · "}
                    {currentShipment.speed.changePercent > 0 ? "+" : ""}
                    {currentShipment.speed.changePercent}%
                  </>
                ) : null}
                {currentShipment.speed.road ? ` on ${currentShipment.speed.road}` : ""}
              </span>
            </div>
          ) : null}

          {hasFuel ? (
            <div className="ops-telemetry-callout ops-telemetry-callout--fuel">
              <span className="ops-telemetry-callout__label">{text.fuel}</span>
              <span className="ops-telemetry-callout__value">
                {currentShipment.fuel?.percent !== undefined
                  ? `${currentShipment.fuel.percent}%`
                  : null}
                {currentShipment.fuel?.percent !== undefined &&
                currentShipment.fuel?.range !== undefined
                  ? " · "
                  : null}
                {currentShipment.fuel?.range !== undefined ? (
                  <span className="ops-telemetry-callout__value-muted">
                    {currentShipment.fuel.range.toLocaleString(activeLocale)}{" "}
                    {currentShipment.fuel.rangeUnit ?? "mi"}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}

          {hasReefer && currentShipment.reefer ? (
            <div className="ops-telemetry-callout ops-telemetry-callout--reefer">
              <span className="ops-telemetry-callout__label">{text.reefer}</span>
              <span className="ops-telemetry-callout__value">
                {currentShipment.reefer.temperature}°{currentShipment.reefer.unit}
                {currentShipment.reefer.setPoint !== undefined ? (
                  <span className="ops-telemetry-callout__value-muted">
                    {" · "}
                    {text.set} {currentShipment.reefer.setPoint}°{currentShipment.reefer.unit}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}

          {hasCargo ? (
            <div className="ops-telemetry-callout ops-telemetry-callout--cargo">
              <span className="ops-telemetry-callout__label">{text.load}</span>
              <span className="ops-telemetry-callout__value">
                {currentShipment.cargo?.pallets !== undefined
                  ? `${currentShipment.cargo.pallets}${currentShipment.cargo.capacity !== undefined ? ` / ${currentShipment.cargo.capacity}` : ""} ${text.pallets}`
                  : null}
                {currentShipment.cargo?.pallets !== undefined &&
                currentShipment.cargo?.weight !== undefined
                  ? " · "
                  : null}
                {currentShipment.cargo?.weight !== undefined ? (
                  <span className="ops-telemetry-callout__value-muted">
                    {currentShipment.cargo.weight.toLocaleString(activeLocale)}{" "}
                    {currentShipment.cargo.weightUnit ?? "lb"}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* 3. Thanh lộ trình + Detour Arc + Các điểm dừng */}
      <div className="ops-priority-route-progress" aria-label={text.route}>
        {currentShipment.detour?.label ? (
          <div
            className="ops-priority-detour-overlay"
            style={{ left: `${detourArcLeft}%`, width: `${detourArcWidth}%` }}
          >
            <div className="ops-priority-detour-pill">
              <AgentOrbIcon size={15} />
              <span className="ops-priority-detour-pill__label">
                {currentShipment.detour.label}
              </span>
              {currentShipment.detour.savedMinutes !== undefined ? (
                <span className="ops-priority-detour-pill__saved">
                  -{currentShipment.detour.savedMinutes} min
                </span>
              ) : null}
            </div>
            <svg
              aria-hidden="true"
              className="ops-priority-detour-arc"
              preserveAspectRatio="none"
              viewBox="0 0 200 32"
            >
              <path
                d="M 4 30 Q 100 -8 196 30"
                fill="none"
                stroke="#6638f0"
                strokeDasharray="2.5 3.5"
                strokeWidth="1.6"
              />
            </svg>
          </div>
        ) : null}

        <div className="ops-route-track">
          <div className="ops-route-track__base" />
          <div
            className="ops-route-track__done"
            style={{ width: `${derivedProgress}%` }}
          />
          {hasCongestion ? (
            <div
              className="ops-route-track__congestion"
              style={{
                left: `${congestionStart}%`,
                width: `${congestionEnd - congestionStart}%`,
              }}
            />
          ) : null}
          {derivedProgress > 0 && derivedProgress < 100 ? (
            <span
              aria-hidden="true"
              className="ops-route-track__truck"
              style={{ left: `${derivedProgress}%` }}
            >
              <Truck size={11} />
            </span>
          ) : null}
        </div>

        <div className="ops-route-timeline">
          {stops.map((stop, idx) => {
            const isLast = idx === stops.length - 1;
            const isFirst = idx === 0;
            return (
              <div
                key={stop.id}
                className={[
                  "ops-route-timeline__stop",
                  stop.completed ? "ops-route-timeline__stop--passed" : "",
                  isFirst ? "is-first" : "",
                  isLast ? "is-last" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="ops-route-timeline__dot" aria-hidden="true" />
                <div className="ops-route-timeline__content">
                  <div className="ops-route-timeline__name">{stop.name}</div>
                  <div
                    className={`ops-route-timeline__time${stop.estimated ? " is-estimated" : ""}`}
                  >
                    {stop.time
                      ? stop.estimated
                        ? `${text.etaPrefix}${stop.time}`
                        : stop.time
                      : "—"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {congestion ? (
          <div
            className="ops-route-congestion-caption"
            style={{ left: `${(congestionStart! + congestionEnd!) / 2}%` }}
          >
            <strong>{congestion.label}</strong>
            {congestion.changePercent !== undefined ? (
              <span>
                {congestion.changePercent > 0 ? "+" : ""}
                {congestion.changePercent}% {text.speed.toLowerCase()}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </OpsCard>
  );
});
