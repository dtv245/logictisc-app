import { describe, expect, it } from "vitest";

import {
  MAP_ICON_IDS,
  MAP_ICONS,
  buildMapIconSvg,
  buildVehicleHeadingSvg,
  MAP_ICON_PALETTE,
  MAP_ROUTE_COLOR,
  MAP_VEHICLE_COLOR,
  type MapIconId,
  createMapIconElement,
  extractGlyph,
  vehicleIconId,
} from "@/lib/mapbox/mapIcons";
import {
  mapIconImageId,
  placeIconLayer,
  vehicleHeadingLayer,
  vehicleIconLayer,
} from "@/lib/mapbox/registerMapIcons";

describe("mapIcons", () => {
  it("mỗi icon có glyph hoặc hình tự vẽ, dựng được SVG cho cả light và dark", () => {
    // Dấu xe và ghim tự vẽ; các icon còn lại lấy glyph Maki/Temaki.
    const selfDrawn = new Set(["pin", "vehicle"]);
    for (const id of MAP_ICON_IDS) {
      const def = MAP_ICONS[id] as { glyph?: string; shape: string };
      if (!selfDrawn.has(def.shape)) expect(extractGlyph(def.glyph ?? "")).toMatch(/<(path|circle|polygon|rect)/);
      for (const theme of ["light", "dark"] as const) {
        const { svg, width, height } = buildMapIconSvg(id, theme, 2);
        expect(svg.startsWith("<svg")).toBe(true);
        expect(svg).not.toContain("<?xml");
        expect(width).toBeGreaterThan(0);
        expect(height).toBeGreaterThan(0);
      }
    }
  });

  it("glyph đã bỏ fill gốc để tô lại màu", () => {
    expect(extractGlyph('<svg viewBox="0 0 15 15"><path id="x" fill="#000" d="M0 0h1z"/></svg>')).toBe('<path d="M0 0h1z"/>');
  });

  it("đổi trạng thái xe sang id icon, kể cả trạng thái của dashboard", () => {
    expect(vehicleIconId("in_use")).toBe("vehicle-in_use");
    expect(vehicleIconId("moving")).toBe("vehicle-in_use");
    expect(vehicleIconId("idle")).toBe("vehicle-available");
    expect(vehicleIconId("signal_lost")).toBe("vehicle-signal_lost");
    expect(vehicleIconId("lạ")).toBe("vehicle-unknown");
    expect(vehicleIconId(undefined)).toBe("vehicle-unknown");
  });

  it("vẽ xe là vòng tròn tím than có chấm mang màu trạng thái, đúng tâm khung", () => {
    const moving = buildMapIconSvg("vehicle-in_use", "light");
    const idle = buildMapIconSvg("vehicle-available", "light");
    for (const { svg } of [moving, idle]) expect(svg).toContain(MAP_VEHICLE_COLOR);
    expect(moving.svg).toContain(MAP_ICON_PALETTE.moving.light);
    expect(idle.svg).toContain(MAP_ICON_PALETTE.available.light);
    expect(moving.width).toBe(moving.height);
    // Mất tín hiệu: vòng tròn rỗng, nét đứt, chấm xám.
    const lost = buildMapIconSvg("vehicle-signal_lost", "light").svg;
    expect(lost).toContain("stroke-dasharray");
    expect(lost).toContain(MAP_ICON_PALETTE.inactive.light);
    expect(moving.svg).not.toContain("stroke-dasharray");
  });

  it("chấm của xe cùng màu với chấm của nhãn trong bảng", () => {
    const paint = (id: MapIconId) => MAP_ICON_PALETTE[MAP_ICONS[id].color].light;
    expect(paint("vehicle-in_use")).toBe("#3B82F6");
    expect(paint("vehicle-available")).toBe("#10B981");
    expect(paint("vehicle-delayed")).toBe("#F43F5E");
    expect(paint("vehicle-maintenance")).toBe("#F59E0B");
    expect(paint("vehicle-out_of_service")).toBe("#94A3B8");
    expect(MAP_ROUTE_COLOR).toBe("#3B82F6");
  });

  it("ghim điểm đã hoàn thành in dấu check thay cho chữ cái", () => {
    const done = buildMapIconSvg("stop-delivery-done", "light").svg;
    expect(done).toContain(MAP_ICON_PALETTE.delivery.light);
    expect(done).toContain("stroke-linecap");
    expect(done).not.toContain(">B<");
    expect(buildMapIconSvg("stop-delivery", "light").svg).toContain(">B<");
  });

  it("mũi tên hướng đi cùng khung với dấu xe để xoay quanh cùng một tâm", () => {
    expect(buildVehicleHeadingSvg(2).width).toBe(buildMapIconSvg("vehicle-in_use", "light", 2).width);
  });

  it("tạo phần tử DOM có aria-label", () => {
    const el = createMapIconElement("stop-pickup", "light");
    expect(el.getAttribute("aria-label")).toBe("Điểm lấy hàng");
    expect(el.querySelector("svg")).not.toBeNull();
  });

  it("layer trỏ đúng tên ảnh đã nạp", () => {
    expect(mapIconImageId("vehicle-in_use")).toBe("ceta-vehicle-in_use");
    expect(JSON.stringify(vehicleIconLayer("v", "s").layout)).toContain("ceta-vehicle-");
    expect(placeIconLayer("p", "s", "dark").type).toBe("symbol");
  });

  it("dấu xe luôn đứng thẳng và không mang nhãn", () => {
    const layer = vehicleIconLayer("v", "s");
    expect(layer.layout?.["icon-rotate"]).toBeUndefined();
    expect(layer.layout?.["text-field"]).toBeUndefined();
    // Xe đang chọn là phần tử DOM, không vẽ trùng ở lớp này.
    expect(JSON.stringify(layer.filter)).toContain('["!",["boolean",["get","selected"],false]]');
  });

  it("xe còn tín hiệu có mũi tên xoay theo heading, cùng cỡ với dấu xe", () => {
    const heading = vehicleHeadingLayer("h", "s");
    expect(heading.layout?.["icon-rotate"]).toEqual(["get", "heading"]);
    expect(heading.layout?.["icon-rotation-alignment"]).toBe("map");
    expect(heading.layout?.["icon-size"]).toEqual(vehicleIconLayer("v", "s").layout?.["icon-size"]);
    expect(JSON.stringify(heading.filter)).toContain("signal_lost");
    expect(heading.paint?.["icon-color"]).toBe(MAP_VEHICLE_COLOR);
  });
});
