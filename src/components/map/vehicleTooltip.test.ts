import { describe, expect, it } from "vitest";

import { buildVehicleTooltipElement, vehicleIdentityLabel, type VehicleTooltipLabels } from "@/components/map/vehicleTooltip";

const labels: VehicleTooltipLabels = {
  status: (status) => `status:${status}`,
  updatedAt: (time) => `at ${time}`,
  updatedAtUnavailable: "no time",
  staleLocation: "old position",
};

describe("vehicleTooltip", () => {
  it("shows the fleet code beside the plate only when they differ", () => {
    expect(vehicleIdentityLabel("36C-334.45", "TRK-020")).toBe("TRK-020 · 36C-334.45");
    expect(vehicleIdentityLabel("36C-334.45", "")).toBe("36C-334.45");
    expect(vehicleIdentityLabel("TRK-020", "TRK-020")).toBe("TRK-020");
  });

  it("lists identity, status and position time, and flags a stale position", () => {
    const el = buildVehicleTooltipElement(
      { plate: "36C-334.45", code: "TRK-020", status: "in_use", updatedAt: "2026-11-20T10:05:00", stale: true },
      labels,
    );
    expect(el.textContent).toContain("TRK-020 · 36C-334.45");
    expect(el.textContent).toContain("status:in_use");
    expect(el.textContent).toContain("at 10:05");
    expect(el.textContent).toContain("old position");
  });

  it("says when the position time is unknown and never renders markup from data", () => {
    const el = buildVehicleTooltipElement({ plate: "<b>x</b>", status: "available" }, labels);
    expect(el.textContent).toContain("no time");
    expect(el.querySelector("b")).toBeNull();
    expect(el.textContent).not.toContain("old position");
  });
});
