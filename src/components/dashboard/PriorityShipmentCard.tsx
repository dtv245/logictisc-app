import React, { memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import truckReference from "@/assets/dashboard/priority-truck.png";
import { OpsCard } from "@/components/dashboard/primitives/Card";
import { CardSkeleton, OpsErrorState } from "@/components/dashboard/primitives/DashboardStates";
import { priorityLabelKeys } from "@/components/dashboard/priorityShipmentLabels";
import type { PriorityShipmentViewModel, ShipmentCardLocale } from "@/types/dashboard/priority-shipment.types";
import { createLocaleLabels, resolveSupportedLocale } from "@/locales";
import { PriorityShipmentHeader } from "@/components/dashboard/PriorityShipmentHeader";
import { PriorityTruckTelemetry } from "@/components/dashboard/PriorityTruckTelemetry";
import { PriorityRouteProgress } from "@/components/dashboard/PriorityRouteProgress";
import "./PriorityShipmentCard.scss";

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
      <PriorityShipmentHeader
        currentShipment={currentShipment}
        fixedT={fixedT}
        handleNext={handleNext}
        handlePrev={handlePrev}
        hasDetourEta={hasDetourEta}
        isEtaLate={isEtaLate}
        list={list}
        metaParts={metaParts}
        onSelectShipment={onSelectShipment}
        riskTone={riskTone}
        safeIndex={safeIndex}
        text={text}
      />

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

        <PriorityTruckTelemetry
          activeLocale={activeLocale}
          currentShipment={currentShipment}
          driverSubline={driverSubline}
          hasCargo={hasCargo}
          hasDriver={hasDriver}
          hasFuel={hasFuel}
          hasReefer={hasReefer}
          hasSpeed={hasSpeed}
          text={text}
        />
      </div>

      {/* 3. Thanh lộ trình + Detour Arc + Các điểm dừng */}
      <PriorityRouteProgress
        congestion={congestion}
        congestionEnd={congestionEnd}
        congestionStart={congestionStart}
        currentShipment={currentShipment}
        derivedProgress={derivedProgress}
        detourArcLeft={detourArcLeft}
        detourArcWidth={detourArcWidth}
        hasCongestion={hasCongestion}
        stops={stops}
        text={text}
      />
    </OpsCard>
  );
});
