/**
 * SPLIT-02: DOM elements and popup HTML of the dispatch map markers.
 * Moved from components/tms-flow/MapboxDispatchMapCanvas.tsx; markup unchanged.
 * Every value placed in HTML goes through escapeHtml.
 */
import {
  MAP_ICON_HALO,
  MAP_ICON_PALETTE,
  MAP_ICON_SIZE,
  MAP_ICONS,
  buildMapIconSvg,
  buildVehicleHeadingSvg,
  vehicleIconId,
  vehicleLocationIconId,
  type MapIconId,
  type MapTheme,
} from "@/lib/mapbox/mapIcons";
import type { DispatchMapStopInfo, DispatchMapVehiclePoint, DispatchMapWaypoint } from "@/types/tms-flow/mapbox.types";
import { escapeHtml } from "@/utils/tms-flow/dispatchMapFeatures";

/** Pin colour of a stop, from the shared icon palette (popups sit on white, so the light tone). */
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
    `background:${waypoint.done ? color : "#ffffff"}`,
    `color:${waypoint.done ? "#ffffff" : color}`,
    "font:700 11px/18px system-ui,sans-serif",
    "text-align:center",
    "cursor:pointer",
    "box-shadow:0 1px 3px rgba(15,23,42,.35)",
  ].join(";");
  return el;
}

export function buildWaypointPopupHtml(waypoint: DispatchMapWaypoint, title: string): string {
  return `
    <div style="font-size:13px;line-height:1.45;color:#0f172a;max-width:240px;">
      <div style="font-weight:700;margin-bottom:2px;color:${stopPinColor(waypoint.kind)};">
        #${escapeHtml(String(waypoint.sequence))} · ${escapeHtml(title)}
      </div>
      <div style="font-weight:600;color:#1e293b;">${escapeHtml(waypoint.label)}</div>
      <div style="color:#475569;margin-top:2px;">${escapeHtml(waypoint.address)}</div>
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

export interface VehicleMarkerOptions {
  licensePlateLabel: string;
  statusText: string;
  symbol: string;
  theme: MapTheme;
}

/** Status colour of a vehicle icon for the given map theme. */
export function vehicleIconColor(status: DispatchMapVehiclePoint["displayStatus"], theme: MapTheme): string {
  return MAP_ICON_PALETTE[MAP_ICONS[vehicleIconId(status)].color][theme];
}

const hasHeading = (vehicle: DispatchMapVehiclePoint): vehicle is DispatchMapVehiclePoint & { heading: number } =>
  typeof vehicle.heading === "number" && Number.isFinite(vehicle.heading);

/**
 * Fills a vehicle marker element. The vehicle of the selected load is its GPS location: a blue
 * puck (grey once the signal is lost) with a heading arrow and the plate below. Every other
 * vehicle is a top-down truck in its status colour, rotated by heading. Called again on an
 * existing marker when the vehicle or the theme changes, so its popup stays attached.
 *
 * The root element is positioned by mapboxgl.Marker through its own `transform`; rotation
 * is therefore applied to a child, and the root carries no transform or transition. The plate
 * label hangs below the frame, so the frame's centre stays on [lng, lat].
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

  const icon = buildMapIconSvg(assigned ? vehicleLocationIconId(signalLost) : vehicleIconId(vehicle.displayStatus), theme);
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
  if (assigned) {
    parts.push(`<span aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;">${icon.svg}</span>`);
    if (hasHeading(vehicle) && !signalLost) {
      // buildVehicleHeadingSvg draws the arrow in black (it is an SDF image on map layers); recolour it here.
      const arrow = buildVehicleHeadingSvg().svg.replace('fill="#000000"', `fill="${MAP_ICON_PALETTE.location[theme]}"`);
      parts.push(
        `<span aria-hidden="true" data-role="heading" style="position:absolute;inset:0;` +
          `transform:rotate(${Math.round(vehicle.heading)}deg);pointer-events:none;">${arrow}</span>`,
      );
    }
    // The label border follows the puck: blue, or grey once the GPS signal is lost.
    const tone = MAP_ICON_PALETTE[signalLost ? "inactive" : "location"][theme];
    parts.push(
      `<span style="position:absolute;top:${icon.height - 4}px;left:50%;transform:translateX(-50%);` +
        `padding:1px 6px;border-radius:999px;background:${MAP_ICON_HALO[theme]};` +
        `border:1px solid ${tone};color:${theme === "light" ? "#1F2933" : "#E4E9EE"};` +
        `font-size:11px;font-weight:600;line-height:16px;white-space:nowrap;pointer-events:none;">` +
        `${escapeHtml(vehicle.licensePlate)}</span>`,
    );
  } else {
    // The truck itself shows the direction; a lost signal means the heading is no longer true.
    const rotation = hasHeading(vehicle) && !signalLost ? Math.round(vehicle.heading) : 0;
    parts.push(
      `<span aria-hidden="true" data-role="truck" style="position:absolute;inset:0;` +
        `transform:rotate(${rotation}deg);pointer-events:none;">${icon.svg}</span>`,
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
