import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LegendPin, LegendRouteLine, LegendTruck } from "@/components/map/MapLegendIcons";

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

  it("renders route line", () => {
    const { container } = render(<LegendRouteLine />);
    expect(container.querySelector(".map-legend__line")).toBeInTheDocument();
  });
});
