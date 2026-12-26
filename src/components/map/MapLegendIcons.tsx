import type { FC } from "react";

import { MAP_ICONS, MAP_ICON_SIZE, MAP_ROUTE_COLOR, buildMapIconSvg, type MapIconId } from "@/lib/mapbox/mapIcons";

/**
 * Legend glyphs drawn from the same SVGs as the map icons (lib/mapbox/mapIcons), so the
 * legend matches what is on the map. Icon bodies use the light tone in both themes; the
 * legend sits on the app surface, so the light-theme halo is used.
 */
/**
 * The vehicle and puck frames leave room for rotation and the heading arrow, which a legend
 * never shows; crop the viewBox to the drawing so it reads as large as the pins.
 */
const CROPPED_BODY: Partial<Record<(typeof MAP_ICONS)[MapIconId]["shape"], number>> = {
  vehicle: 42,
  puck: 28,
};

function legendSvg(id: MapIconId, height: number): { svg: string; width: number } {
  const natural = buildMapIconSvg(id, "light");
  const body = CROPPED_BODY[MAP_ICONS[id].shape];
  if (body === undefined) {
    // buildMapIconSvg scales the frame by its last argument; the viewBox keeps the drawing intact.
    const { svg, width } = buildMapIconSvg(id, "light", height / natural.height);
    return { svg, width };
  }
  const inset = (natural.width - body) / 2;
  const svg = natural.svg.replace(
    /^<svg([^>]*?) width="[^"]*" height="[^"]*" viewBox="[^"]*"/,
    `<svg$1 width="${height}" height="${height}" viewBox="${inset} ${inset} ${body} ${body}"`,
  );
  return { svg, width: height };
}

const LegendIcon: FC<{ id: MapIconId; height: number; className: string }> = ({ id, height, className }) => {
  const { svg, width } = legendSvg(id, height);
  return (
    <span
      className={className}
      style={{ display: "inline-flex", width, height, lineHeight: 0, flexShrink: 0 }}
      aria-hidden="true"
      // Static SVG built from the icon set; no caller text goes into it.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

interface LegendPinProps {
  /** Kept for callers; the pin draws its own A / B letter. */
  label: string;
  type: "origin" | "destination";
  size?: number;
}

export const LegendPin: FC<LegendPinProps> = ({ type, size = 18 }) => (
  <LegendIcon
    id={type === "origin" ? "stop-pickup" : "stop-delivery"}
    height={Math.round((size * MAP_ICON_SIZE.pin.height) / MAP_ICON_SIZE.pin.width)}
    className={`map-legend__pin map-legend__pin--${type}`}
  />
);

interface LegendTruckProps {
  variant?: "selected" | "moving" | "idle";
  size?: number;
}

/** "selected" is the GPS puck the map draws for the chosen vehicle; the others are fleet trucks. */
export const LegendTruck: FC<LegendTruckProps> = ({ variant = "selected", size = 20 }) => (
  <LegendIcon
    id={variant === "selected" ? "vehicle-location" : variant === "idle" ? "vehicle-available" : "vehicle-in_use"}
    height={size}
    className={`map-legend__truck map-legend__truck--${variant}`}
  />
);

export const LegendRouteLine: FC<{ color?: string }> = ({ color = MAP_ROUTE_COLOR }) => (
  <span
    className="map-legend__line"
    style={{
      display: "inline-block",
      width: 22,
      height: 4,
      borderRadius: 2,
      backgroundColor: color,
      flexShrink: 0,
    }}
    aria-hidden="true"
  />
);
