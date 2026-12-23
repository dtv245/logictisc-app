/**
 * Hover tooltip of a vehicle marker. Built with textContent only, so plates and
 * codes coming from the API can never inject markup.
 */
import type { VehicleIconStatus } from "@/components/map/vehicleLayer.types";
import { formatVehicleUpdatedTimeLabel } from "@/utils/tms-flow/mapboxFormat";

export interface VehicleTooltipData {
  plate: string;
  code?: string | null;
  status: VehicleIconStatus;
  updatedAt?: string | null;
  stale?: boolean;
}

export interface VehicleTooltipLabels {
  status: (status: VehicleIconStatus) => string;
  updatedAt: (time: string) => string;
  updatedAtUnavailable: string;
  staleLocation: string;
}

/** "TRK-020 · 36C-334.45" when both are known and differ, otherwise whichever exists. */
export function vehicleIdentityLabel(plate: string, code?: string | null): string {
  const trimmedCode = code?.trim();
  if (!trimmedCode || trimmedCode === plate) return plate;
  return `${trimmedCode} · ${plate}`;
}

export function buildVehicleTooltipElement(data: VehicleTooltipData, labels: VehicleTooltipLabels): HTMLElement {
  const root = document.createElement("div");
  root.className = "map-vehicle-tooltip__content";
  root.setAttribute("data-testid", "vehicle-tooltip");

  const title = document.createElement("strong");
  title.textContent = vehicleIdentityLabel(data.plate, data.code);
  root.append(title);

  const status = document.createElement("div");
  status.textContent = labels.status(data.status);
  root.append(status);

  const time = formatVehicleUpdatedTimeLabel(data.updatedAt);
  const updated = document.createElement("div");
  updated.className = "map-vehicle-tooltip__muted";
  updated.textContent = time ? labels.updatedAt(time) : labels.updatedAtUnavailable;
  root.append(updated);

  if (data.stale) {
    const stale = document.createElement("div");
    stale.className = "map-vehicle-tooltip__stale";
    stale.textContent = labels.staleLocation;
    root.append(stale);
  }
  return root;
}
