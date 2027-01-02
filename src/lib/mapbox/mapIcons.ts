/**
 * Bộ icon bản đồ của dự án, vẽ theo kiểu POI gốc của Mapbox để marker hòa vào bản đồ nền:
 * - Glyph lấy từ Maki (bộ icon chính thức của Mapbox) và Temaki (bổ sung xe tải, cẩu, lốp...), giấy phép CC0.
 * - Màu dịu (giảm bão hòa), viền mảnh, KHÔNG gradient / bóng đổ → không bị cảm giác "nhựa".
 * - Mỗi icon có bản light và dark, khớp mapbox://styles/mapbox/light-v11 và dark-v11.
 *
 * Bốn kiểu hình:
 *   poi     — chỉ glyph + halo, giống điểm POI của Mapbox (kho, cảng, trạm xăng...)
 *   badge   — glyph trắng trong vòng tròn nhỏ (sự cố giao thông)
 *   vehicle — vòng tròn tím than có hình xe tải, chấm trạng thái ở góc phải trên; mũi tên hướng đi là ảnh SDF riêng
 *   pin     — ghim giọt nước A/B cho điểm lấy / giao hàng; điểm đã xong in dấu check
 */

import makiAirport from "@mapbox/maki/icons/airport.svg?raw";
import makiCarRepair from "@mapbox/maki/icons/car-repair.svg?raw";
import makiCaution from "@mapbox/maki/icons/caution.svg?raw";
import makiChargingStation from "@mapbox/maki/icons/charging-station.svg?raw";
import makiCommercial from "@mapbox/maki/icons/commercial.svg?raw";
import makiConstruction from "@mapbox/maki/icons/construction.svg?raw";
import makiFuel from "@mapbox/maki/icons/fuel.svg?raw";
import makiHarbor from "@mapbox/maki/icons/harbor.svg?raw";
import makiRestArea from "@mapbox/maki/icons/highway-rest-area.svg?raw";
import makiIndustry from "@mapbox/maki/icons/industry.svg?raw";
import makiParking from "@mapbox/maki/icons/parking.svg?raw";
import makiRail from "@mapbox/maki/icons/rail.svg?raw";
import makiRoadAccident from "@mapbox/maki/icons/road-accident.svg?raw";
import makiRoadblock from "@mapbox/maki/icons/roadblock.svg?raw";
import makiToll from "@mapbox/maki/icons/toll.svg?raw";
import makiWarehouse from "@mapbox/maki/icons/warehouse.svg?raw";
import temakiCrane from "temaki/icons/crane.svg?raw";
import temakiHeightRestrictor from "temaki/icons/height_restrictor.svg?raw";
import temakiStorageTank from "temaki/icons/storage_tank.svg?raw";
import temakiTire from "temaki/icons/tire.svg?raw";

export type MapTheme = "light" | "dark";
export type MapIconShape = "poi" | "badge" | "vehicle" | "pin";

interface ThemeColor {
  light: string;
  dark: string;
}

/**
 * Màu trên bản đồ. Nhóm xe là màu chấm trạng thái, trùng với chấm của nhãn trong bảng: đang chạy xanh dương,
 * sẵn sàng xanh lá, trễ đỏ, bảo dưỡng vàng, ngừng chạy xám. Địa điểm và dịch vụ giữ màu dịu, cùng tông
 * với bản đồ nền light-v11 / dark-v11.
 */
export const MAP_ICON_PALETTE = {
  moving: { light: "#3B82F6", dark: "#60A5FA" },
  available: { light: "#10B981", dark: "#34D399" },
  delayed: { light: "#F43F5E", dark: "#FB7185" },
  maintenance: { light: "#F59E0B", dark: "#FBBF24" },
  inactive: { light: "#94A3B8", dark: "#94A3B8" },
  pickup: { light: "#10B981", dark: "#34D399" },
  delivery: { light: "#F43F5E", dark: "#FB7185" },
  logistics: { light: "#4A6580", dark: "#9DB6D0" },
  industry: { light: "#8A6440", dark: "#CFAE88" },
  water: { light: "#2C7DA0", dark: "#7CC0DC" },
  rail: { light: "#66597F", dark: "#B2A6CC" },
  service: { light: "#5C6670", dark: "#AAB4BE" },
  danger: { light: "#B83A32", dark: "#E5867E" },
  warning: { light: "#B8741A", dark: "#E0A458" },
} as const satisfies Record<string, ThemeColor>;

export type MapIconColorKey = keyof typeof MAP_ICON_PALETTE;

/** Thân của mọi dấu xe và cụm xe; trạng thái nằm ở chấm góc phải trên. */
export const MAP_VEHICLE_COLOR = "#4F46E5";

/** Phần đường xe còn phải đi trên mọi bản đồ. */
export const MAP_ROUTE_COLOR = "#3B82F6";

/** Tuyến theo thứ tự điểm dừng đang được đề xuất, chưa áp dụng. */
export const MAP_ROUTE_PROPOSED_COLOR: ThemeColor = { light: "#6A3AFE", dark: "#A78BFA" };

/** Thời gian vẽ hết tuyến đề xuất khi áp dụng. */
export const ROUTE_DRAW_MS = 800;

/** Phần đường xe đã đi qua. */
export const MAP_ROUTE_DONE_COLOR = "#94A3B8";

/** Màu halo / viền tách icon khỏi nền bản đồ (thay cho bóng đổ). */
export const MAP_ICON_HALO: ThemeColor = { light: "#FFFFFF", dark: "#111827" };

export interface MapIconDef {
  glyph?: string;
  shape: MapIconShape;
  color: MapIconColorKey;
  /** Nhãn tiếng Việt để hiển thị chú thích / aria-label. */
  label: string;
  /** Chữ cái in trong ghim (chỉ cho shape "pin"). */
  letter?: string;
  /** Ghim của điểm đã hoàn thành: in dấu check thay cho chữ cái. */
  check?: boolean;
  /** Xe mất tín hiệu: vòng tròn rỗng, viền đứt. */
  hollow?: boolean;
}

export const MAP_ICONS = {
  // Xe trong đội — id = "vehicle-" + trạng thái của DispatchMapVehicleStatus. Màu là màu của chấm trạng thái.
  "vehicle-in_use": { shape: "vehicle", color: "moving", label: "Xe đang chạy" },
  "vehicle-available": { shape: "vehicle", color: "available", label: "Xe sẵn sàng" },
  "vehicle-delayed": { shape: "vehicle", color: "delayed", label: "Xe trễ lịch" },
  "vehicle-maintenance": { shape: "vehicle", color: "maintenance", label: "Xe bảo dưỡng" },
  "vehicle-out_of_service": { shape: "vehicle", color: "inactive", label: "Xe ngừng hoạt động" },
  "vehicle-signal_lost": { shape: "vehicle", color: "inactive", label: "Mất tín hiệu", hollow: true },
  "vehicle-unknown": { shape: "vehicle", color: "inactive", label: "Chưa rõ trạng thái" },

  // Điểm dừng của lô hàng
  "stop-pickup": { shape: "pin", color: "pickup", label: "Điểm lấy hàng", letter: "A" },
  "stop-delivery": { shape: "pin", color: "delivery", label: "Điểm giao hàng", letter: "B" },
  "stop-pickup-done": { shape: "pin", color: "pickup", label: "Đã lấy hàng", check: true },
  "stop-delivery-done": { shape: "pin", color: "delivery", label: "Đã giao hàng", check: true },
  "stop-waypoint": { shape: "pin", color: "inactive", label: "Điểm dừng giữa" },

  // Cơ sở logistics
  "facility-warehouse": { glyph: makiWarehouse, shape: "poi", color: "logistics", label: "Kho / depot" },
  "facility-container-yard": { glyph: temakiCrane, shape: "poi", color: "logistics", label: "Bãi container" },
  "facility-port": { glyph: makiHarbor, shape: "poi", color: "water", label: "Cảng" },
  "facility-rail": { glyph: makiRail, shape: "poi", color: "rail", label: "Ga / ICD đường sắt" },
  "facility-airport": { glyph: makiAirport, shape: "poi", color: "rail", label: "Sân bay hàng hóa" },
  "facility-customer": { glyph: makiIndustry, shape: "poi", color: "industry", label: "Nhà máy khách hàng" },
  "facility-office": { glyph: makiCommercial, shape: "poi", color: "industry", label: "Văn phòng khách hàng" },
  "facility-tank-farm": { glyph: temakiStorageTank, shape: "poi", color: "industry", label: "Kho bồn" },

  // Dịch vụ dọc đường
  "service-fuel": { glyph: makiFuel, shape: "poi", color: "service", label: "Trạm xăng dầu" },
  "service-charging": { glyph: makiChargingStation, shape: "poi", color: "service", label: "Trạm sạc" },
  "service-parking": { glyph: makiParking, shape: "poi", color: "service", label: "Bãi đỗ xe tải" },
  "service-rest-area": { glyph: makiRestArea, shape: "poi", color: "service", label: "Trạm dừng nghỉ" },
  "service-toll": { glyph: makiToll, shape: "poi", color: "service", label: "Trạm thu phí" },
  "service-repair": { glyph: makiCarRepair, shape: "poi", color: "service", label: "Gara sửa chữa" },
  "service-tire": { glyph: temakiTire, shape: "poi", color: "service", label: "Vá / thay lốp" },

  // Sự cố giao thông
  "event-accident": { glyph: makiRoadAccident, shape: "badge", color: "danger", label: "Tai nạn" },
  "event-closure": { glyph: makiRoadblock, shape: "badge", color: "danger", label: "Cấm đường" },
  "event-construction": { glyph: makiConstruction, shape: "badge", color: "warning", label: "Công trình" },
  "event-congestion": { glyph: makiCaution, shape: "badge", color: "warning", label: "Ùn tắc" },
  "event-height-limit": { glyph: temakiHeightRestrictor, shape: "badge", color: "warning", label: "Giới hạn chiều cao" },
} as const satisfies Record<string, MapIconDef>;

export type MapIconId = keyof typeof MAP_ICONS;
export const MAP_ICON_IDS = Object.keys(MAP_ICONS) as MapIconId[];

/** Ảnh SDF mũi tên hướng đi; tô màu bằng icon-color, xoay bằng icon-rotate. */
export const VEHICLE_HEADING_ICON = "vehicle-heading";

/** Kích thước hiển thị (CSS px) của từng kiểu hình. */
export const MAP_ICON_SIZE: Record<MapIconShape, { width: number; height: number }> = {
  poi: { width: 21, height: 21 },
  badge: { width: 24, height: 24 },
  // Chừa chỗ cho mũi tên hướng đi quanh vòng tròn.
  vehicle: { width: 48, height: 48 },
  pin: { width: 26, height: 35 },
};

/** Độ phân giải ảnh nạp vào Mapbox (ảnh px trên mỗi CSS px). Dấu xe phóng to theo zoom nên cần ảnh dày hơn. */
export const MAP_ICON_PIXEL_RATIO: Record<MapIconShape, number> = {
  poi: 2,
  badge: 2,
  vehicle: 4,
  pin: 2,
};

/** Điểm neo khớp tọa độ: ghim neo ở mũi nhọn, còn lại neo giữa. */
export const MAP_ICON_ANCHOR: Record<MapIconShape, "center" | "bottom"> = {
  poi: "center",
  badge: "center",
  vehicle: "center",
  pin: "bottom",
};

/** Đổi trạng thái xe (dispatch map hoặc dashboard) sang id dấu xe. */
export function vehicleIconId(status: string | null | undefined): MapIconId {
  const normalized = status === "moving" ? "in_use" : status === "idle" ? "available" : status;
  const id = `vehicle-${normalized ?? "unknown"}`;
  return id in MAP_ICONS && MAP_ICONS[id as MapIconId].shape === "vehicle" ? (id as MapIconId) : "vehicle-unknown";
}

/** Bán kính vòng tròn của dấu xe, chưa tính viền. */
export const VEHICLE_RADIUS = 15;

/** Hình xe tải của lucide (24×24), cùng bộ biểu tượng với phần còn lại của app. */
const TRUCK_GLYPH =
  '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/>' +
  '<path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>' +
  '<circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>';

/** Lấy phần thân của file SVG (bỏ khai báo XML, thẻ svg, id và fill) để tự tô màu. */
export function extractGlyph(svgRaw: string): string {
  const withoutProlog = svgRaw.replace(/<\?xml[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<!--[\s\S]*?-->/g, "");
  const inner = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(withoutProlog)?.[1] ?? "";
  return inner
    .replace(/\s(id|fill|style|class)="[^"]*"/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const glyphCache = new Map<string, string>();
function glyphOf(raw: string): string {
  let glyph = glyphCache.get(raw);
  if (glyph === undefined) {
    glyph = extractGlyph(raw);
    glyphCache.set(raw, glyph);
  }
  return glyph;
}

/** Glyph Maki/Temaki vẽ trong khung 15×15; đặt glyph vào ô vuông `box` có tâm (cx, cy). */
function placeGlyph(glyph: string, cx: number, cy: number, box: number, attrs: string): string {
  const scale = box / 15;
  const x = cx - box / 2;
  const y = cy - box / 2;
  return `<g transform="translate(${x} ${y}) scale(${scale})" ${attrs}>${glyph}</g>`;
}

export interface BuiltMapIcon {
  svg: string;
  width: number;
  height: number;
}

/**
 * Dựng SVG cho một icon. `pixelRatio` = 2 khi rasterize cho map.addImage (sắc nét trên màn hình retina);
 * = 1 khi chèn trực tiếp vào DOM marker hoặc trang xem trước.
 */
export function buildMapIconSvg(id: MapIconId, theme: MapTheme, pixelRatio = 1): BuiltMapIcon {
  const def: MapIconDef = MAP_ICONS[id];
  const { width, height } = MAP_ICON_SIZE[def.shape];
  const color = MAP_ICON_PALETTE[def.color];
  const halo = MAP_ICON_HALO[theme];
  const hairline = theme === "light" ? "rgba(17,24,39,0.22)" : "rgba(255,255,255,0.18)";
  const glyph = def.glyph ? glyphOf(def.glyph) : "";
  let body = "";

  switch (def.shape) {
    case "poi": {
      // Giống POI của Mapbox: glyph màu theo nhóm, halo cùng màu nền bản đồ.
      const c = width / 2;
      body =
        placeGlyph(glyph, c, c, 15, `fill="${halo}" stroke="${halo}" stroke-width="2.4" stroke-linejoin="round"`) +
        placeGlyph(glyph, c, c, 15, `fill="${color[theme]}"`);
      break;
    }
    case "badge": {
      const c = width / 2;
      body =
        `<circle cx="${c}" cy="${c}" r="${c - 0.5}" fill="${hairline}"/>` +
        `<circle cx="${c}" cy="${c}" r="${c - 1}" fill="${halo}"/>` +
        `<circle cx="${c}" cy="${c}" r="${c - 2.5}" fill="${color.light}"/>` +
        placeGlyph(glyph, c, c, 11, `fill="#FFFFFF"`);
      break;
    }
    case "vehicle": {
      const c = width / 2;
      const r = VEHICLE_RADIUS;
      const dot = { x: c + 12, y: c - 12 };
      const ink = def.hollow ? MAP_VEHICLE_COLOR : "#FFFFFF";
      body =
        `<circle cx="${c}" cy="${c}" r="${r + 2.5}" fill="${hairline}"/>` +
        `<circle cx="${c}" cy="${c}" r="${r + 2}" fill="#FFFFFF"/>` +
        (def.hollow
          ? `<circle cx="${c}" cy="${c}" r="${r - 0.8}" fill="none" stroke="${MAP_VEHICLE_COLOR}" stroke-width="1.6" stroke-dasharray="3 2.4"/>`
          : `<circle cx="${c}" cy="${c}" r="${r}" fill="${MAP_VEHICLE_COLOR}"/>`) +
        `<g transform="translate(${c - 8} ${c - 8}) scale(${16 / 24})" fill="none" stroke="${ink}" stroke-width="2" ` +
        `stroke-linecap="round" stroke-linejoin="round">${TRUCK_GLYPH}</g>` +
        `<circle cx="${dot.x}" cy="${dot.y}" r="7" fill="${halo}"/>` +
        `<circle cx="${dot.x}" cy="${dot.y}" r="5.5" fill="${color.light}"/>`;
      break;
    }
    case "pin": {
      // Ghim giọt nước phẳng; mũi nhọn chạm đáy khung (anchor "bottom").
      const cx = width / 2;
      const cy = 12;
      const r = 10;
      const tipY = height - 1;
      const drop = (radius: number, tip: number) =>
        `M ${cx - radius} ${cy} A ${radius} ${radius} 0 1 1 ${cx + radius} ${cy} ` +
        `C ${cx + radius} ${cy + radius * 0.75} ${cx + radius * 0.35} ${tip - 5} ${cx} ${tip} ` +
        `C ${cx - radius * 0.35} ${tip - 5} ${cx - radius} ${cy + radius * 0.75} ${cx - radius} ${cy} Z`;
      const center = def.check
        ? `<path d="M ${cx - 4.2} ${cy + 0.2} L ${cx - 1.2} ${cy + 3.2} L ${cx + 4.4} ${cy - 2.8}" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
        : def.letter
          ? `<text x="${cx}" y="${cy + 4.2}" text-anchor="middle" font-family="Inter Variable, DIN Pro, Roboto, Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${def.letter}</text>`
          : `<circle cx="${cx}" cy="${cy}" r="3.2" fill="#FFFFFF"/>`;
      body =
        `<path d="${drop(r + 2.5, tipY + 0.5)}" fill="${hairline}"/>` +
        `<path d="${drop(r + 2, tipY)}" fill="${halo}"/>` +
        `<path d="${drop(r, tipY - 2.6)}" fill="${color.light}"/>` +
        center;
      break;
    }
  }

  return {
    width: width * pixelRatio,
    height: height * pixelRatio,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width * pixelRatio}" height="${height * pixelRatio}" ` +
      `viewBox="0 0 ${width} ${height}">${body}</svg>`,
  };
}

/** Mũi tên hướng đi sát ngoài dấu xe (màu đen, nạp dạng SDF để tô lại). Cùng khung với dấu xe. */
export function buildVehicleHeadingSvg(pixelRatio = 1): BuiltMapIcon {
  const { width, height } = MAP_ICON_SIZE.vehicle;
  const c = width / 2;
  return {
    width: width * pixelRatio,
    height: height * pixelRatio,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width * pixelRatio}" height="${height * pixelRatio}" viewBox="0 0 ${width} ${height}">` +
      `<path d="M ${c} 0.5 L ${c + 5} 6.4 Q ${c} 4.6 ${c - 5} 6.4 Z" fill="#000000"/></svg>`,
  };
}

/** Phần tử DOM cho mapboxgl.Marker (marker cần popup / click), dùng chung SVG với lớp symbol. */
export function createMapIconElement(id: MapIconId, theme: MapTheme, ariaLabel?: string): HTMLSpanElement {
  const { svg, width, height } = buildMapIconSvg(id, theme);
  const el = document.createElement("span");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", ariaLabel ?? MAP_ICONS[id].label);
  el.style.cssText = `display:block;width:${width}px;height:${height}px;line-height:0;cursor:pointer`;
  el.innerHTML = svg;
  return el;
}
