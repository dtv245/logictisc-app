import { describe, expect, it } from "vitest";

import {
  MAP_ICON_IDS,
  MAP_ICONS,
  buildMapIconSvg,
  buildVehicleHeadingSvg,
  MAP_ICON_PALETTE,
  MAP_ROUTE_COLOR,
  type MapIconId,
  createMapIconElement,
  extractGlyph,
  vehicleIconId,
  vehicleLocationIconId,
} from "@/lib/mapbox/mapIcons";
import {
  mapIconImageId,
  placeIconLayer,
  vehicleHeadingLayer,
  vehicleIconLayer,
  vehicleLocationLayer,
} from "@/lib/mapbox/registerMapIcons";

describe("mapIcons", () => {
  it("mỗi icon có glyph hoặc hình tự vẽ, dựng được SVG cho cả light và dark", () => {
    // Xe tải, chấm vị trí và ghim tự vẽ; các icon còn lại lấy glyph Maki/Temaki.
    const selfDrawn = new Set(["pin", "vehicle", "puck"]);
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
    // "location" là chấm của xe đang chọn, không phải một trạng thái của xe trong đội.
    expect(vehicleIconId("location")).toBe("vehicle-unknown");
  });

  it("vẽ xe trong đội là xe tải nhìn từ trên xuống, màu theo trạng thái, giữa khung để xoay quanh tâm", () => {
    const moving = buildMapIconSvg("vehicle-in_use", "light");
    const idle = buildMapIconSvg("vehicle-available", "light");
    expect(moving.svg).toContain(MAP_ICON_PALETTE.moving.light);
    expect(idle.svg).toContain(MAP_ICON_PALETTE.available.light);
    expect(moving.svg).toMatch(/<rect /);
    expect(moving.width).toBe(moving.height);
    // Mất tín hiệu: thân xe rỗng, nét đứt.
    expect(buildMapIconSvg("vehicle-signal_lost", "light").svg).toContain("stroke-dasharray");
  });

  it("tô xe cùng màu với nhãn trong bảng: đang chạy xanh dương, sẵn sàng xanh lá, trễ đỏ", () => {
    const paint = (id: MapIconId) => MAP_ICON_PALETTE[MAP_ICONS[id].color].light;
    expect(paint("vehicle-in_use")).toBe("#1677FF");
    expect(paint("vehicle-available")).toBe("#389E0D");
    expect(paint("vehicle-delayed")).toBe("#CF1322");
    expect(paint("vehicle-maintenance")).toBe("#FAAD14");
    expect(paint("vehicle-out_of_service")).toBe("#8C8C8C");
    expect(MAP_ROUTE_COLOR).toBe(MAP_ICON_PALETTE.moving.light);
  });

  it("vẽ vị trí xe đang chọn là chấm GPS xanh dương có halo, xám khi mất GPS", () => {
    expect(vehicleLocationIconId(false)).toBe("vehicle-location");
    expect(vehicleLocationIconId(true)).toBe("vehicle-location-lost");
    const puck = buildMapIconSvg("vehicle-location", "light").svg;
    expect(puck).toContain(MAP_ICON_PALETTE.location.light);
    expect(puck).toContain('fill-opacity="0.18"');
    const lost = buildMapIconSvg("vehicle-location-lost", "light").svg;
    expect(lost).toContain(MAP_ICON_PALETTE.inactive.light);
    expect(lost).not.toContain(MAP_ICON_PALETTE.location.light);
  });

  it("ghim điểm đã hoàn thành in dấu check thay cho chữ cái", () => {
    const done = buildMapIconSvg("stop-delivery-done", "light").svg;
    expect(done).toContain(MAP_ICON_PALETTE.delivery.light);
    expect(done).toContain("stroke-linecap");
    expect(done).not.toContain(">B<");
    expect(buildMapIconSvg("stop-delivery", "light").svg).toContain(">B<");
  });

  it("mũi tên hướng đi cùng khung với chấm vị trí của xe đang chọn", () => {
    expect(buildVehicleHeadingSvg(2).width).toBe(buildMapIconSvg("vehicle-location", "light", 2).width);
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

  it("xe trong đội xoay theo heading, nằm phẳng trên bản đồ, đứng thẳng khi mất tín hiệu và không mang nhãn", () => {
    const layer = vehicleIconLayer("v", "s");
    expect(layer.layout?.["icon-rotation-alignment"]).toBe("map");
    expect(layer.layout?.["icon-rotate"]).toEqual([
      "case",
      ["==", ["get", "status"], "signal_lost"],
      0,
      ["coalesce", ["get", "heading"], 0],
    ]);
    expect(layer.layout?.["text-field"]).toBeUndefined();
    // Xe đang chọn được vẽ bằng chấm vị trí, không vẽ trùng ở lớp này.
    expect(JSON.stringify(layer.filter)).toContain('["!",["boolean",["get","selected"],false]]');
  });

  it("chỉ xe đang chọn có chấm vị trí, biển số và mũi tên hướng đi", () => {
    const location = vehicleLocationLayer("l", "s", "light");
    expect(JSON.stringify(location.filter)).toContain('["boolean",["get","selected"],false]');
    expect(location.layout?.["text-field"]).toEqual(["get", "plate"]);
    expect(location.layout?.["icon-anchor"]).toBe("center");
    expect(JSON.stringify(location.layout?.["icon-image"])).toContain("ceta-vehicle-location-lost");
    const heading = vehicleHeadingLayer("h", "s", "dark");
    expect(JSON.stringify(heading.filter)).toContain('["boolean",["get","selected"],false]');
    expect(JSON.stringify(heading.filter)).toContain("signal_lost");
    expect(heading.paint?.["icon-color"]).toBe(MAP_ICON_PALETTE.location.dark);
  });
});
