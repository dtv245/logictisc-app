import { Button, Space } from "antd";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import type { TFunction } from "i18next";

import type { PriorityShipmentLabels } from "@/components/dashboard/priorityShipmentLabels";
import type { PriorityShipmentViewModel } from "@/types/dashboard/priority-shipment.types";
import { AgentOrbIcon } from "@/components/dashboard/AgentOrbIcon";

interface PriorityShipmentHeaderProps {
  currentShipment: PriorityShipmentViewModel;
  fixedT: TFunction<"translation", undefined>;
  handleNext: () => void;
  handlePrev: () => void;
  hasDetourEta: boolean;
  isEtaLate: boolean;
  list: readonly PriorityShipmentViewModel[];
  metaParts: (string | undefined)[];
  onSelectShipment: ((shipmentId: string) => void) | undefined;
  riskTone: "warning" | "danger" | "success" | "neutral";
  safeIndex: number;
  text: PriorityShipmentLabels;
}

/** Mã lô, chuyển lô và thời gian đến/trễ. */
export const PriorityShipmentHeader = ({
  currentShipment,
  fixedT,
  handleNext,
  handlePrev,
  hasDetourEta,
  isEtaLate,
  list,
  metaParts,
  onSelectShipment,
  riskTone,
  safeIndex,
  text,
}: PriorityShipmentHeaderProps) => (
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
);
