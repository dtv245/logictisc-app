import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LegendPin, LegendRouteLine, LegendTruck } from "@/components/map/MapLegendIcons";
import { MAP_ICON_PALETTE } from "@/lib/mapbox/mapIcons";

describe("MapLegendIcons", () => {
  it("renders origin pin A with proper background and label", () => {
    const { container } = render(<LegendPin label="A" type="origin" />);
    expect(screen.getByText("A")).toBeInTheDocument();
    const pin = container.querySelector(".map-legend__pin--origin");
    expect(pin).toBeInTheDocument();
  });

  it("renders destination pin B with proper styling", () => {
    const { container } = render(<LegendPin label="B" type="destination" />);
    expect(screen.getByText("B")).toBeInTheDocument();
    const pin = container.querySelector(".map-legend__pin--destination");
    expect(pin).toBeInTheDocument();
  });

  it("renders truck icons with different variants", () => {
    const { container, rerender } = render(<LegendTruck variant="selected" />);
    expect(container.querySelector(".map-legend__truck--selected")).toBeInTheDocument();

    rerender(<LegendTruck variant="moving" />);
    expect(container.querySelector(".map-legend__truck--moving")).toBeInTheDocument();

    rerender(<LegendTruck variant="idle" />);
    expect(container.querySelector(".map-legend__truck--idle")).toBeInTheDocument();
  });

  it("draws legend glyphs from the map icon set, flat (no shadows)", () => {
    const { container } = render(
      <>
        <LegendPin label="A" type="origin" />
        <LegendPin label="B" type="destination" />
        <LegendTruck variant="moving" />
      </>,
    );
    const html = container.innerHTML;
    expect(html).toContain(MAP_ICON_PALETTE.pickup.light);
    expect(html).toContain(MAP_ICON_PALETTE.delivery.light);
    expect(html).toContain(MAP_ICON_PALETTE.moving.light);
    expect(html).not.toMatch(/box-shadow|drop-shadow/i);
  });

  it("crops the truck and the GPS puck to their drawing so they read as large as the pins", () => {
    const { container, rerender } = render(<LegendTruck variant="moving" size={20} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("1 1 42 42");
    expect(svg?.getAttribute("width")).toBe("20");
    expect(svg?.getAttribute("height")).toBe("20");
    rerender(<LegendTruck variant="selected" size={20} />);
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe("3 3 28 28");
    // The selected vehicle is the blue GPS puck the map draws.
    expect(container.innerHTML).toContain(MAP_ICON_PALETTE.location.light);
  });

  it("renders route line", () => {
    const { container } = render(<LegendRouteLine />);
    expect(container.querySelector(".map-legend__line")).toBeInTheDocument();
  });
});
