import { describe, expect, it } from "vitest";

import { FOCUS_VEHICLE_ZOOM, focusPadding, planFocusCamera, separationZoom } from "@/utils/tms-flow/focusCamera";

const noPanels = { top: 0, right: 0, bottom: 0, left: 0 };
const truck = [106.67, 10.77] as const;
const pickup = [106.7, 10.8] as const;
const dropoff = [105.78, 19.8] as const;

describe("focusCamera", () => {
  it("pads 40px beyond each open panel and keeps at least 90px for the tab bar", () => {
    expect(focusPadding({ top: 30, right: 320, bottom: 200, left: 360 })).toEqual({ top: 90, right: 360, bottom: 240, left: 400 });
    expect(focusPadding({ top: 120, right: 0, bottom: 0, left: 0 })).toEqual({ top: 160, right: 40, bottom: 40, left: 40 });
  });

  it("flies to a lone vehicle at zoom 11 within a second", () => {
    const plan = planFocusCamera({ vehicle: truck }, noPanels);
    expect(plan).toMatchObject({ kind: "fly", center: truck, zoom: FOCUS_VEHICLE_ZOOM });
    expect(plan?.duration).toBeLessThanOrEqual(1000);
  });

  it("frames vehicle, A and B together", () => {
    const plan = planFocusCamera({ vehicle: truck, pickup, dropoff }, { top: 60, right: 300, bottom: 180, left: 340 });
    expect(plan).toMatchObject({
      kind: "fit",
      bounds: [[105.78, 10.77], [106.7, 19.8]],
      padding: { top: 100, right: 340, bottom: 220, left: 380 },
    });
  });

  it("flies to the vehicle in vehicle mode even when the stops are known", () => {
    expect(planFocusCamera({ vehicle: truck, pickup, dropoff, mode: "vehicle" }, noPanels)).toMatchObject({ kind: "fly", center: truck });
  });

  it("zooms in until the nearest neighbour separates, within 11…15", () => {
    expect(separationZoom(truck, [])).toBe(11);
    // ~25 km away: already apart at zoom 11.
    expect(separationZoom(truck, [[106.82, 10.94]])).toBe(11);
    // ~300 m away: needs a closer zoom.
    const close = separationZoom(truck, [[106.6728, 10.7700]]);
    expect(close).toBeGreaterThan(11);
    expect(close).toBeLessThanOrEqual(15);
  });

  it("falls back to the overview, and returns null when there is nothing to show", () => {
    expect(planFocusCamera({ overview: [truck, pickup] }, noPanels)).toMatchObject({ kind: "fit" });
    expect(planFocusCamera({}, noPanels)).toBeNull();
    expect(planFocusCamera({ vehicle: [0, 0] }, noPanels)).toBeNull();
  });
});
