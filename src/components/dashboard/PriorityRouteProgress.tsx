import { Truck } from "lucide-react";

import type { PriorityShipmentLabels } from "@/components/dashboard/priorityShipmentLabels";
import { AgentOrbIcon } from "@/components/dashboard/AgentOrbIcon";
import type { PriorityShipmentViewModel, ShipmentRouteStop } from "@/types/dashboard/priority-shipment.types";

interface PriorityRouteProgressProps {
  congestion: PriorityShipmentViewModel["congestion"];
  congestionEnd: number | null;
  congestionStart: number | null;
  currentShipment: PriorityShipmentViewModel;
  derivedProgress: number;
  detourArcLeft: number;
  detourArcWidth: number;
  hasCongestion: boolean;
  stops: readonly ShipmentRouteStop[];
  text: PriorityShipmentLabels;
}

/** Tiến độ tuyến, đường vòng, điểm dừng và đoạn tắc. */
export const PriorityRouteProgress = ({
  congestion,
  congestionEnd,
  congestionStart,
  currentShipment,
  derivedProgress,
  detourArcLeft,
  detourArcWidth,
  hasCongestion,
  stops,
  text,
}: PriorityRouteProgressProps) => (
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
      {hasCongestion && congestionStart !== null && congestionEnd !== null ? (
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
);
