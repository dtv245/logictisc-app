import { describe, expect, it } from "vitest";

import {
  buildStopPopupHtml,
  buildVehiclePopupHtml,
  createRouteBadgeElement,
  createStopMarkerElement,
  createVehicleMarkerElement,
  renderVehicleMarkerElement,
  STOP_MARKER_OPTIONS,
  stopPinColor,
  stopPopupOffset,
} from "@/lib/mapbox/dispatchMapMarkers";
import { MAP_ICON_HALO, MAP_ICON_PALETTE, MAP_ICON_SIZE, MAP_VEHICLE_COLOR } from "@/lib/mapbox/mapIcons";
import type { DispatchMapStopInfo, DispatchMapVehiclePoint } from "@/types/tms-flow/mapbox.types";

const stop = {
  kind: "pickup",
  badge: "A",
  label: "<b>Kho</b>",
  address: "1 Lê Lợi",
  lat: 10.5,
  lng: 106.25,
  hasValidCoordinates: true,
} as DispatchMapStopInfo;

const vehicle = {
  id: "v1",
  licensePlate: "51C<script>",
  driverName: null,
  lat: 10,
  lng: 106,
  heading: 90,
  displayStatus: "moving",
  isAssignedToSelectedLoad: true,
  updatedAt: null,
} as unknown as DispatchMapVehiclePoint;

describe("dispatch map stop markers", () => {
  it("colours pins from the shared icon palette", () => {
    expect(stopPinColor("pickup")).toBe(MAP_ICON_PALETTE.pickup.light);
    expect(stopPinColor("delivery")).toBe(MAP_ICON_PALETTE.delivery.light);
  });

  it("builds a labelled pin button and an escaped popup", () => {
    const el = createStopMarkerElement(stop, "Điểm lấy hàng");
    expect(el.tagName).toBe("BUTTON");
    expect(el.className).toContain("tms-mapbox-stop-marker--pickup");
    expect(el.getAttribute("aria-label")).toBe("A: Điểm lấy hàng - 1 Lê Lợi");
    expect(el.querySelector("svg")).not.toBeNull();
    expect(el.style.width).toBe(`${MAP_ICON_SIZE.pin.width}px`);
    expect(el.style.height).toBe(`${MAP_ICON_SIZE.pin.height}px`);
    // Flat icon: no drop shadow anywhere on the marker.
    expect(el.outerHTML).not.toMatch(/drop-shadow|box-shadow|Gradient/);
    const html = buildStopPopupHtml(stop, "Điểm lấy hàng");
    expect(html).toContain("&lt;b&gt;Kho&lt;/b&gt;");
    expect(html).toContain("10.500000, 106.250000");
  });
});

describe("dispatch map stop pin placement", () => {
  it("anchors the pin tip on the coordinate and opens popups clear of the pin", () => {
    expect(STOP_MARKER_OPTIONS).toEqual({ anchor: "bottom", offset: [0, 0] });
    const offset = stopPopupOffset();
    expect(offset.bottom).toEqual([0, -MAP_ICON_SIZE.pin.height]);
    expect(offset.top).toEqual([0, 0]);
    expect(offset.left[0]).toBeGreaterThan(0);
    expect(offset.right[0]).toBeLessThan(0);
  });

  it("shows a check-mark pin for a stop that is done", () => {
    const done = createStopMarkerElement({ ...stop, done: true }, "Điểm lấy hàng");
    expect(done.className).toContain("tms-mapbox-stop-marker--done");
    expect(done.innerHTML).not.toContain(">A<");
    expect(createStopMarkerElement(stop, "Điểm lấy hàng").innerHTML).toContain(">A<");
  });

  it("draws the dark-theme pin in the dark palette", () => {
    const light = createStopMarkerElement(stop, "A", "light").innerHTML;
    const dark = createStopMarkerElement(stop, "A", "dark").innerHTML;
    expect(dark).not.toBe(light);
  });
});

describe("dispatch map vehicle markers", () => {
  it("escapes plate and uses the no-driver label in the popup", () => {
    const html = buildVehiclePopupHtml(
      vehicle,
      { licensePlateLabel: "Biển số", assignedVehicleBadgeLabel: "Xe được gán", driverLabel: "Tài xế", noDriverLabel: "Chưa có", statusLabel: "Trạng thái" },
      { statusText: "Đang chạy", symbol: "▶", textColor: "#123456", updatedLine: "Cập nhật lúc 10:00" },
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("51C&lt;script&gt;");
    expect(html).toContain("Chưa có");
    expect(html).toContain("Xe được gán");
  });

  const options = { licensePlateLabel: "Biển số", statusText: "Đang chạy", symbol: "▶", theme: "light" as const };

  const fleetVehicle = { ...vehicle, isAssignedToSelectedLoad: false };

  it("draws every vehicle as a circle with a status dot; only the assigned one has a ring and its plate", () => {
    const assigned = createVehicleMarkerElement(vehicle, options);
    expect(assigned.dataset.testid).toBe("mapbox-vehicle-marker-v1");
    expect(assigned.className).toContain("--assigned");
    expect(assigned.querySelector("script")).toBeNull();
    expect(assigned.textContent).toContain("51C<script>");
    expect(assigned.querySelector('[data-role="selected"]')).not.toBeNull();
    const other = createVehicleMarkerElement(fleetVehicle, options);
    expect(other.className).toContain("--secondary");
    expect(other.querySelector('[data-role="selected"]')).toBeNull();
    expect(other.textContent).toBe("");
    for (const el of [assigned, other]) {
      const truck = el.querySelector('[data-role="truck"]')?.innerHTML;
      expect(truck).toContain(MAP_VEHICLE_COLOR);
      expect(truck).toContain(MAP_ICON_PALETTE.moving.light);
    }
    expect(`${assigned.outerHTML}${other.outerHTML}`).not.toMatch(/box-shadow|drop-shadow/);
  });

  it("rotates only the arrow by heading, never the truck or the marker root", () => {
    for (const item of [fleetVehicle, vehicle]) {
      const el = createVehicleMarkerElement(item, options);
      expect(el.style.transform).toBe("");
      expect(el.style.transition).toBe("");
      expect(el.querySelector<HTMLElement>('[data-role="truck"]')?.style.transform).toBe("");
      const arrow = el.querySelector<HTMLElement>('[data-role="heading"]');
      expect(arrow?.style.transform).toBe("rotate(90deg)");
      // The arrow takes the vehicle colour instead of the SDF black.
      expect(arrow?.innerHTML).toContain(MAP_VEHICLE_COLOR);
      expect(arrow?.innerHTML).not.toContain("#000000");
    }
  });

  it("drops the arrow without a heading or when the GPS signal is lost", () => {
    expect(createVehicleMarkerElement({ ...vehicle, heading: null }, options).querySelector('[data-role="heading"]')).toBeNull();
    for (const item of [fleetVehicle, vehicle]) {
      const lost = createVehicleMarkerElement({ ...item, displayStatus: "signal_lost" }, options);
      expect(lost.querySelector('[data-role="heading"]')).toBeNull();
      expect(lost.innerHTML).toContain("stroke-dasharray");
      expect(lost.innerHTML).toContain(MAP_ICON_PALETTE.inactive.light);
      expect(lost.innerHTML).not.toContain(MAP_ICON_PALETTE.moving.light);
    }
  });

  it("re-renders an existing element in place for a new heading, status and theme", () => {
    const el = createVehicleMarkerElement(fleetVehicle, options);
    renderVehicleMarkerElement(el, { ...fleetVehicle, heading: 180 }, { ...options, theme: "dark" });
    expect(el.querySelector<HTMLElement>('[data-role="heading"]')?.style.transform).toBe("rotate(180deg)");
    // The dot keeps the status tone; its outline follows the dark map.
    expect(el.innerHTML).toContain(MAP_ICON_PALETTE.moving.light);
    expect(el.innerHTML).toContain(MAP_ICON_HALO.dark);
    renderVehicleMarkerElement(el, { ...fleetVehicle, displayStatus: "available", heading: 270 }, options);
    expect(el.querySelector<HTMLElement>('[data-role="heading"]')?.style.transform).toBe("rotate(270deg)");
    expect(el.innerHTML).toContain(MAP_ICON_PALETTE.available.light);
  });

  it("hangs the plate beside the circle so the circle stays centred on the GPS point", () => {
    const el = createVehicleMarkerElement(vehicle, options);
    const label = [...el.querySelectorAll<HTMLElement>("span")].find((span) => span.textContent === "51C<script>");
    expect(Number.parseFloat(label?.style.left ?? "0")).toBeGreaterThanOrEqual(MAP_ICON_SIZE.vehicle.width);
    expect(el.style.width).toBe(`${MAP_ICON_SIZE.vehicle.width}px`);
    expect(el.style.height).toBe(`${MAP_ICON_SIZE.vehicle.height}px`);
  });
});

describe("route midpoint badge", () => {
  it("shows the text as plain text", () => {
    const badge = createRouteBadgeElement("<i>12 km</i>");
    expect(badge.textContent).toBe("<i>12 km</i>");
    expect(badge.querySelector("i")).toBeNull();
  });
});
