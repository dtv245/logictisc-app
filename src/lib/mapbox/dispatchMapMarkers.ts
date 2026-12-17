/**
 * SPLIT-02: DOM elements and popup HTML of the dispatch map markers.
 * Moved from components/tms-flow/MapboxDispatchMapCanvas.tsx; markup unchanged.
 * Every value placed in HTML goes through escapeHtml.
 */
import type { DispatchMapStopInfo, DispatchMapVehiclePoint } from "@/types/tms-flow/mapbox.types";
import { escapeHtml } from "@/utils/tms-flow/dispatchMapFeatures";

/** Pickup pins are green, delivery pins red. */
export const stopPinColor = (kind: DispatchMapStopInfo["kind"]): string =>
  kind === "pickup" ? "#188038" : "#ea4335";

/** Teardrop A/B pin; its tip sits on the stop coordinate (anchor bottom, offset [0, 5]). */
export function createStopMarkerElement(stop: DispatchMapStopInfo, title: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  const pinColor = stopPinColor(stop.kind);
  el.className = `tms-mapbox-stop-marker tms-mapbox-stop-marker--${stop.kind}`;
  el.setAttribute(
    "aria-label",
    `${stop.badge}: ${title} - ${stop.address}`,
  );
  el.style.cssText = [
    "position:relative",
    "display:flex",
    "flex-direction:column",
    "align-items:center",
    "padding:0",
    "margin:0",
    "border:none",
    "background:transparent",
    "cursor:pointer",
    "width:36px",
    "height:46px",
    "z-index:4",
  ].join(";");

  // Mũi ghim chạm chính xác tâm chấm tròn 10px ở đáy (offset [0, 5] khóa tâm chấm tròn tại [lng, lat])
  el.innerHTML = `
    <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 2px 4px rgba(15,23,42,0.35));" aria-hidden="true">
      <path d="M17 1.5C8.44 1.5 1.5 8.44 1.5 17C1.5 27.9 14.55 38.65 16.28 40.02C16.7 40.35 17.3 40.35 17.72 40.02C19.45 38.65 32.5 27.9 32.5 17C32.5 8.44 25.56 1.5 17 1.5Z" fill="${pinColor}" stroke="#ffffff" stroke-width="2.5"/>
      <text x="17" y="21.5" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" font-family="system-ui, -apple-system, sans-serif">${escapeHtml(stop.badge)}</text>
    </svg>
    <span aria-hidden="true" style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:10px;height:10px;border-radius:50%;background:#ffffff;border:2.5px solid ${pinColor};box-shadow:0 1px 3px rgba(15,23,42,0.35);"></span>
  `;
  return el;
}

export function buildStopPopupHtml(stop: DispatchMapStopInfo, title: string): string {
  const pinColor = stopPinColor(stop.kind);
  return `
    <div style="font-size:13px;line-height:1.45;color:#0f172a;max-width:240px;">
      <div style="font-weight:700;margin-bottom:2px;color:${pinColor};">
        ${escapeHtml(stop.badge)} · ${escapeHtml(title)}
      </div>
      <div style="font-weight:600;color:#1e293b;">${escapeHtml(stop.label)}</div>
      <div style="color:#475569;margin-top:2px;">${escapeHtml(stop.address)}</div>
      <div style="color:#64748b;margin-top:4px;font-size:11px;font-family:monospace;">
        ${(stop.lat as number).toFixed(6)}, ${(stop.lng as number).toFixed(6)}
      </div>
    </div>
  `;
}

/** Distance / duration label shown at the middle of the route. */
export function createRouteBadgeElement(text: string): HTMLDivElement {
  const badgeEl = document.createElement("div");
  badgeEl.className = "tms-mapbox-route-midpoint-badge";
  badgeEl.setAttribute("data-testid", "mapbox-route-midpoint-badge");
  badgeEl.style.cssText = [
    "padding:4px 10px",
    "border-radius:999px",
    "background:rgba(15, 23, 42, 0.88)",
    "color:#ffffff",
    "border:1.5px solid #ffffff",
    "box-shadow:0 2px 8px rgba(15,23,42,0.22)",
    "font-size:12px",
    "font-weight:600",
    "white-space:nowrap",
    "pointer-events:none",
  ].join(";");
  badgeEl.textContent = text;
  return badgeEl;
}

export interface VehiclePopupLabels {
  licensePlateLabel: string;
  assignedVehicleBadgeLabel: string;
  driverLabel: string;
  noDriverLabel: string;
  statusLabel: string;
}

export interface VehicleStatusDisplay {
  statusText: string;
  symbol: string;
  textColor: string;
  updatedLine: string;
}

export function buildVehiclePopupHtml(
  vehicle: DispatchMapVehiclePoint,
  { licensePlateLabel, assignedVehicleBadgeLabel, driverLabel, noDriverLabel, statusLabel }: VehiclePopupLabels,
  { statusText, symbol, textColor, updatedLine }: VehicleStatusDisplay,
): string {
  return `
    <div style="font-size:13px;line-height:1.5;color:#0f172a;min-width:190px;">
      <div style="font-weight:700;font-size:14px;margin-bottom:4px;">
        ${escapeHtml(licensePlateLabel)}: ${escapeHtml(vehicle.licensePlate)}
      </div>
      ${
        vehicle.isAssignedToSelectedLoad
          ? `<div style="display:inline-block;padding:1px 8px;border-radius:999px;background:#dbeafe;color:#1e40af;font-weight:600;font-size:12px;margin-bottom:4px;">${escapeHtml(assignedVehicleBadgeLabel)}</div>`
          : ""
      }
      <div>
        <strong>${escapeHtml(driverLabel)}:</strong> ${escapeHtml(vehicle.driverName || noDriverLabel)}
      </div>
      <div>
        <strong>${escapeHtml(statusLabel)}:</strong>
        <span style="font-weight:600;color:${textColor};">${symbol} ${escapeHtml(statusText)}</span>
      </div>
      <div style="color:#475569;margin-top:2px;font-size:12px;">
        ${escapeHtml(updatedLine)}
      </div>
    </div>
  `;
}

/** Large labelled marker for the assigned vehicle, small dot for the others. */
export function createVehicleMarkerElement(
  vehicle: DispatchMapVehiclePoint,
  { licensePlateLabel, statusText, symbol, borderColor }: { licensePlateLabel: string; statusText: string; symbol: string; borderColor: string },
): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = vehicle.isAssignedToSelectedLoad
    ? "tms-mapbox-vehicle-marker tms-mapbox-vehicle-marker--assigned"
    : "tms-mapbox-vehicle-marker tms-mapbox-vehicle-marker--secondary";
  el.setAttribute("data-testid", `mapbox-vehicle-marker-${vehicle.id}`);
  el.setAttribute(
    "aria-label",
    `${licensePlateLabel} ${vehicle.licensePlate} - ${statusText}`,
  );
  el.title = `${vehicle.licensePlate} · ${symbol} ${statusText}`;

  // KHÔNG gắn `transition: transform` lên root element của mapboxgl.Marker
  // vì Mapbox dùng transform để neo marker khi pan/zoom (gắn transition sẽ làm marker bị trôi lệch tọa độ).
  const dotColor = vehicle.isAssignedToSelectedLoad ? "#1a73e8" : borderColor;
  const rotationStyle =
    typeof vehicle.heading === "number" ? `transform:rotate(${Math.round(vehicle.heading)}deg);` : "";

  if (vehicle.isAssignedToSelectedLoad) {
    el.style.cssText = [
      "position:relative",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "width:22px",
      "height:22px",
      "padding:0",
      "margin:0",
      "border:none",
      "background:transparent",
      "cursor:pointer",
      "z-index:6",
    ].join(";");

    el.innerHTML = `
      <span aria-hidden="true" style="position:absolute;inset:-9px;border-radius:50%;background:rgba(26,115,232,0.20);border:1.5px solid rgba(26,115,232,0.45);pointer-events:none;"></span>
      <span aria-hidden="true" style="position:relative;width:16px;height:16px;border-radius:50%;background:${dotColor};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.4);display:inline-flex;align-items:center;justify-content:center;${rotationStyle}"></span>
      <span style="position:absolute;bottom:22px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;background:#0f172a;color:#ffffff;border:2px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.35);font-size:12px;font-weight:700;white-space:nowrap;pointer-events:none;">
        <span aria-hidden="true">🚛</span>
        <span>${escapeHtml(vehicle.licensePlate)}</span>
      </span>
    `;
  } else {
    el.style.cssText = [
      "display:inline-flex",
      "align-items:center",
      "justify-content:center",
      "width:16px",
      "height:16px",
      "padding:0",
      "border-radius:50%",
      `background:${dotColor}`,
      "border:2.5px solid #ffffff",
      "box-shadow:0 2px 6px rgba(15,23,42,0.30)",
      "cursor:pointer",
      "opacity:0.92",
    ].join(";");

    el.innerHTML = "";
  }
  return el;
}
