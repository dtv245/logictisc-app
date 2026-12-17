import { describe, expect, it } from "vitest";

import {
  buildStopPopupHtml,
  buildVehiclePopupHtml,
  createRouteBadgeElement,
  createStopMarkerElement,
  createVehicleMarkerElement,
  stopPinColor,
} from "@/lib/mapbox/dispatchMapMarkers";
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
  it("colours pickup green and delivery red", () => {
    expect(stopPinColor("pickup")).toBe("#188038");
    expect(stopPinColor("delivery")).toBe("#ea4335");
  });

  it("builds a labelled pin button and an escaped popup", () => {
    const el = createStopMarkerElement(stop, "Điểm lấy hàng");
    expect(el.tagName).toBe("BUTTON");
    expect(el.className).toContain("tms-mapbox-stop-marker--pickup");
    expect(el.getAttribute("aria-label")).toBe("A: Điểm lấy hàng - 1 Lê Lợi");
    const html = buildStopPopupHtml(stop, "Điểm lấy hàng");
    expect(html).toContain("&lt;b&gt;Kho&lt;/b&gt;");
    expect(html).toContain("10.500000, 106.250000");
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

  it("draws the assigned vehicle with a plate label and the others as a dot", () => {
    const options = { licensePlateLabel: "Biển số", statusText: "Đang chạy", symbol: "▶", borderColor: "#00ff00" };
    const assigned = createVehicleMarkerElement(vehicle, options);
    expect(assigned.dataset.testid).toBe("mapbox-vehicle-marker-v1");
    expect(assigned.className).toContain("--assigned");
    expect(assigned.innerHTML).toContain("rotate(90deg)");
    expect(assigned.querySelector("script")).toBeNull();
    const other = createVehicleMarkerElement({ ...vehicle, isAssignedToSelectedLoad: false }, options);
    expect(other.className).toContain("--secondary");
    expect(other.innerHTML).toBe("");
  });
});

describe("route midpoint badge", () => {
  it("shows the text as plain text", () => {
    const badge = createRouteBadgeElement("<i>12 km</i>");
    expect(badge.textContent).toBe("<i>12 km</i>");
    expect(badge.querySelector("i")).toBeNull();
  });
});
