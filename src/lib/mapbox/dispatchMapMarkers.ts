/**
 * SPLIT-02: DOM elements and popup HTML of the dispatch map markers.
 * Moved from components/tms-flow/MapboxDispatchMapCanvas.tsx; markup unchanged.
 * Every value placed in HTML goes through escapeHtml.
 */
import {
  MAP_ICON_PALETTE,
  MAP_ICON_SIZE,
  MAP_VEHICLE_COLOR,
  buildMapIconSvg,
  buildVehicleHeadingSvg,
  vehicleIconId,
  type MapIconId,
  type MapTheme,
} from "@/lib/mapbox/mapIcons";
import type { DispatchMapStopInfo, DispatchMapVehiclePoint, DispatchMapWaypoint } from "@/types/tms-flow/mapbox.types";
import { escapeHtml } from "@/utils/tms-flow/dispatchMapFeatures";

/** Pin colour of a stop, from the shared icon palette. */
export const stopPinColor = (kind: DispatchMapStopInfo["kind"]): string =>
  MAP_ICON_PALETTE[kind === "pickup" ? "pickup" : "delivery"].light;

/** A/B pin, or the check-mark pin once the stop is done. */
export const stopIconId = (kind: DispatchMapStopInfo["kind"], done = false): MapIconId =>
  kind === "pickup"
    ? done ? "stop-pickup-done" : "stop-pickup"
    : done ? "stop-delivery-done" : "stop-delivery";

/**
 * Marker options for a stop pin. The pin's tip is the bottom edge of its frame, so with
 * anchor "bottom" and no offset it touches [lng, lat] at every zoom.
 */
export const STOP_MARKER_OPTIONS = { anchor: "bottom", offset: [0, 0] } as const;

/**
 * Popup offsets for a stop pin, per popup anchor: a popup above the pin clears its full
 * height, one below starts at the tip, side popups line up with the pin's head.
 */
export function stopPopupOffset(): Record<
  "top" | "top-left" | "top-right" | "bottom" | "bottom-left" | "bottom-right" | "left" | "right",
  [number, number]
> {
  const { width, height } = MAP_ICON_SIZE.pin;
  const head = -Math.round(height * 0.66);
  return {
    top: [0, 0],
    "top-left": [0, 0],
    "top-right": [0, 0],
    bottom: [0, -height],
    "bottom-left": [0, -height],
    "bottom-right": [0, -height],
    left: [Math.round(width / 2), head],
    right: [-Math.round(width / 2), head],
  };
}

/** A/B pin from the shared icon set (stop-pickup / stop-delivery). */
export function createStopMarkerElement(
  stop: DispatchMapStopInfo,
  title: string,
  theme: MapTheme = "light",
): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `tms-mapbox-stop-marker tms-mapbox-stop-marker--${stop.kind}${stop.done ? " tms-mapbox-stop-marker--done" : ""}`;
  el.setAttribute(
    "aria-label",
    `${stop.badge}: ${title} - ${stop.address}`,
  );
  const { svg, width, height } = buildMapIconSvg(stopIconId(stop.kind, stop.done), theme);
  el.style.cssText = [
    "display:block",
    "padding:0",
    "margin:0",
    "border:none",
    "background:transparent",
    "cursor:pointer",
    "line-height:0",
    `width:${width}px`,
    `height:${height}px`,
    "z-index:4",
  ].join(";");
  // The SVG comes from buildMapIconSvg (static markup, no caller text).
  el.innerHTML = svg;
  el.querySelector("svg")?.setAttribute("aria-hidden", "true");
  return el;
}

/** Tiêu đề khung thông tin dùng tông chữ của trạng thái: màu ghim quá sáng để làm chữ. */
const stopTitleClass = (kind: DispatchMapStopInfo["kind"]): string =>
  `map-popup__title map-popup__title--${kind === "pickup" ? "pickup" : "delivery"}`;

export function buildStopPopupHtml(stop: DispatchMapStopInfo, title: string): string {
  return `
    <div class="map-popup">
      <div class="${stopTitleClass(stop.kind)}">${escapeHtml(stop.badge)} · ${escapeHtml(title)}</div>
      <strong>${escapeHtml(stop.label)}</strong>
      <div>${escapeHtml(stop.address)}</div>
      <div class="map-popup__type">
        ${(stop.lat as number).toFixed(6)}, ${(stop.lng as number).toFixed(6)}
      </div>
    </div>
  `;
}

/** Numbered dot for a trip stop that is not the selected load's A/B pin. */
export function createWaypointMarkerElement(waypoint: DispatchMapWaypoint, title: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = `tms-mapbox-waypoint-marker${waypoint.done ? " tms-mapbox-waypoint-marker--done" : ""}`;
  el.setAttribute("data-testid", "mapbox-waypoint-marker");
  el.setAttribute("aria-label", `${waypoint.sequence}: ${title} - ${waypoint.address}`);
  el.textContent = String(waypoint.sequence);
  const color = stopPinColor(waypoint.kind);
  el.style.cssText = [
    "width:22px",
    "height:22px",
    "padding:0",
    "border-radius:50%",
    `border:2px solid ${color}`,
    `background:${waypoint.done ? color : "var(--color-bg-container)"}`,
    `color:${waypoint.done ? "#ffffff" : "var(--color-text)"}`,
    "font:600 11px/18px var(--font-family-base)",
    "text-align:center",
    "cursor:pointer",
    "box-shadow:var(--shadow-md)",
  ].join(";");
  return el;
}

export function buildWaypointPopupHtml(waypoint: DispatchMapWaypoint, title: string): string {
  return `
    <div class="map-popup">
      <div class="${stopTitleClass(waypoint.kind)}">#${escapeHtml(String(waypoint.sequence))} · ${escapeHtml(title)}</div>
      <strong>${escapeHtml(waypoint.label)}</strong>
      <div>${escapeHtml(waypoint.address)}</div>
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
    "background:var(--color-bg-container)",
    "color:var(--color-text)",
    "box-shadow:var(--shadow-md)",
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
    <div class="map-popup">
      <div class="map-popup__title">${escapeHtml(licensePlateLabel)}: ${escapeHtml(vehicle.licensePlate)}</div>
      ${
        vehicle.isAssignedToSelectedLoad
          ? `<div class="map-popup__badge">${escapeHtml(assignedVehicleBadgeLabel)}</div>`
          : ""
      }
      <div>
        <strong>${escapeHtml(driverLabel)}:</strong> ${escapeHtml(vehicle.driverName || noDriverLabel)}
      </div>
      <div>
        <strong>${escapeHtml(statusLabel)}:</strong>
        <span style="font-weight:600;color:${textColor};">${symbol} ${escapeHtml(statusText)}</span>
      </div>
      <div class="map-popup__type">${escapeHtml(updatedLine)}</div>
    </div>
  `;
}

export interface VehicleMarkerOptions {
  licensePlateLabel: string;
  statusText: string;
  symbol: string;
  theme: MapTheme;
}

const hasHeading = (vehicle: DispatchMapVehiclePoint): vehicle is DispatchMapVehiclePoint & { heading: number } =>
  typeof vehicle.heading === "number" && Number.isFinite(vehicle.heading);

/**
 * Fills a vehicle marker element: a circle with a truck and a status dot, and an arrow outside the
 * circle for the heading. The vehicle of the selected load also gets a soft ring and its plate.
 * Called again on an existing marker when the vehicle or the theme changes, so its popup stays attached.
 *
 * The root element is positioned by mapboxgl.Marker through its own `transform`; rotation
 * is therefore applied to a child, and the root carries no transform or transition. The plate
 * hangs to the right of the frame, so the frame's centre stays on [lng, lat].
 */
export function renderVehicleMarkerElement(
  el: HTMLElement,
  vehicle: DispatchMapVehiclePoint,
  { licensePlateLabel, statusText, symbol, theme }: VehicleMarkerOptions,
): void {
  const assigned = vehicle.isAssignedToSelectedLoad;
  const signalLost = vehicle.displayStatus === "signal_lost";
  el.className = assigned
    ? "tms-mapbox-vehicle-marker tms-mapbox-vehicle-marker--assigned"
    : "tms-mapbox-vehicle-marker tms-mapbox-vehicle-marker--secondary";
  el.setAttribute("data-testid", `mapbox-vehicle-marker-${vehicle.id}`);
  el.setAttribute(
    "aria-label",
    `${licensePlateLabel} ${vehicle.licensePlate} - ${statusText}`,
  );
  el.title = `${vehicle.licensePlate} · ${symbol} ${statusText}`;

  const icon = buildMapIconSvg(vehicleIconId(vehicle.displayStatus), theme);
  el.style.cssText = [
    "position:relative",
    "display:block",
    `width:${icon.width}px`,
    `height:${icon.height}px`,
    "padding:0",
    "margin:0",
    "border:none",
    "background:transparent",
    "cursor:pointer",
    "line-height:0",
    `z-index:${assigned ? 6 : 5}`,
  ].join(";");

  const parts: string[] = [];
  const layer = "position:absolute;inset:0;pointer-events:none;";
  if (assigned) {
    parts.push(
      `<span aria-hidden="true" data-role="selected" style="${layer}border-radius:50%;` +
        `background:${MAP_VEHICLE_COLOR};opacity:0.2;"></span>`,
    );
  }
  // A lost signal means the heading is no longer true.
  if (hasHeading(vehicle) && !signalLost) {
    // buildVehicleHeadingSvg draws the arrow in black (it is an SDF image on map layers); recolour it here.
    const arrow = buildVehicleHeadingSvg().svg.replace('fill="#000000"', `fill="${MAP_VEHICLE_COLOR}"`);
    parts.push(
      `<span aria-hidden="true" data-role="heading" style="${layer}` +
        `transform:rotate(${Math.round(vehicle.heading)}deg);">${arrow}</span>`,
    );
  }
  parts.push(`<span aria-hidden="true" data-role="truck" style="${layer}">${icon.svg}</span>`);
  if (assigned) {
    parts.push(
      `<span style="position:absolute;top:50%;left:${icon.width + 2}px;transform:translateY(-50%);` +
        `padding:4px 8px;border-radius:6px;background:${MAP_VEHICLE_COLOR};color:#ffffff;` +
        `font-size:12px;font-weight:500;line-height:16px;white-space:nowrap;pointer-events:none;">` +
        `${escapeHtml(vehicle.licensePlate)}</span>`,
    );
  }
  el.innerHTML = parts.join("");
}

/** Vehicle marker from the shared icon set; see renderVehicleMarkerElement. */
export function createVehicleMarkerElement(
  vehicle: DispatchMapVehiclePoint,
  options: VehicleMarkerOptions,
): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  renderVehicleMarkerElement(el, vehicle, options);
  return el;
}
