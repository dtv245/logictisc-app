import { User } from "lucide-react";

import type { PriorityShipmentLabels } from "@/components/dashboard/priorityShipmentLabels";
import type { PriorityShipmentViewModel } from "@/types/dashboard/priority-shipment.types";
import type { SupportedLocale } from "@/locales/index";

interface PriorityTruckTelemetryProps {
  activeLocale: SupportedLocale;
  currentShipment: PriorityShipmentViewModel;
  driverSubline: string;
  hasCargo: boolean;
  hasDriver: boolean;
  hasFuel: boolean;
  hasReefer: boolean;
  hasSpeed: boolean;
  text: PriorityShipmentLabels;
}

/** Các ô thông số quanh hình xe: tài xế, tốc độ, nhiên liệu, nhiệt độ, hàng. */
export const PriorityTruckTelemetry = ({
  activeLocale,
  currentShipment,
  driverSubline,
  hasCargo,
  hasDriver,
  hasFuel,
  hasReefer,
  hasSpeed,
  text,
}: PriorityTruckTelemetryProps) => (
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
);
