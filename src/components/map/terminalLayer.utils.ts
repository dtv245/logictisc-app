import { MAP_ICON_PALETTE, MAP_ICONS, type MapIconId } from "@/lib/mapbox/mapIcons";
import type { LocatedTerminal } from "@/hooks/tms-flow/useMapTerminals";
import type { TerminalType } from "@/types/terminals/terminal.dto";
import type { Terminal } from "@/types/terminals/terminal.types";
import { escapeHtml } from "@/utils/tms-flow/dispatchMapFeatures";
import { formatTerminalAddress } from "@/utils/terminals/formatTerminalAddress";

/** Map icon of each terminal type (icons come from installMapIcons). */
export const TERMINAL_TYPE_ICON: Record<TerminalType, MapIconId> = {
  SEA_PORT: "facility-port",
  RAIL_TERMINAL: "facility-rail",
  INLAND_DEPOT: "facility-warehouse",
  AIR_CARGO: "facility-airport",
  BORDER_CROSSING: "facility-warehouse",
};

export const terminalIconId = (type: TerminalType | string | null | undefined): MapIconId =>
  TERMINAL_TYPE_ICON[type as TerminalType] ?? "facility-warehouse";

interface TerminalFeatureCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: { id: string; icon: MapIconId; name: string };
  }>;
}

export function buildTerminalFeatureCollection(terminals: readonly LocatedTerminal[]): TerminalFeatureCollection {
  return {
    type: "FeatureCollection",
    features: terminals.map((terminal) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [terminal.longitude, terminal.latitude] },
      properties: { id: terminal.id, icon: terminalIconId(terminal.type), name: terminal.name },
    })),
  };
}

const formatHour = (value?: string | null) => (value ? value.slice(0, 5) : null);

export function buildTerminalPopupHtml(
  terminal: LocatedTerminal,
  labels: { type: string; workingHours: string },
): string {
  const color = MAP_ICON_PALETTE[MAP_ICONS[terminalIconId(terminal.type)].color].light;
  const address = formatTerminalAddress(terminal as unknown as Terminal);
  const open = formatHour(terminal.workingHoursOpen);
  const close = formatHour(terminal.workingHoursClose);
  return `
    <div style="font-size:13px;line-height:1.45;color:#0f172a;max-width:240px;">
      <div style="font-size:11px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.02em;">
        ${escapeHtml(labels.type)} · ${escapeHtml(terminal.code)}
      </div>
      <div style="font-weight:600;color:#1e293b;">${escapeHtml(terminal.name)}</div>
      ${address ? `<div style="color:#475569;margin-top:2px;">${escapeHtml(address)}</div>` : ""}
      ${
        open && close
          ? `<div style="color:#475569;margin-top:2px;">${escapeHtml(labels.workingHours)}: ${escapeHtml(open)}–${escapeHtml(close)}</div>`
          : ""
      }
      <div style="color:#64748b;margin-top:4px;font-size:11px;font-family:monospace;">
        ${terminal.latitude.toFixed(6)}, ${terminal.longitude.toFixed(6)}
      </div>
    </div>
  `;
}
