/**
 * Bộ icon bản đồ của dự án, vẽ theo kiểu POI gốc của Mapbox để marker hòa vào bản đồ nền:
 * - Glyph lấy từ Maki (bộ icon chính thức của Mapbox) và Temaki (bổ sung xe tải, cẩu, lốp...), giấy phép CC0.
 * - Màu dịu (giảm bão hòa), viền mảnh, KHÔNG gradient / bóng đổ → không bị cảm giác "nhựa".
 * - Mỗi icon có bản light và dark, khớp mapbox://styles/mapbox/light-v11 và dark-v11.
 *
 * Năm kiểu hình:
 *   poi     — chỉ glyph + halo, giống điểm POI của Mapbox (kho, cảng, trạm xăng...)
 *   badge   — glyph trắng trong vòng tròn nhỏ (sự cố giao thông)
 *   vehicle — xe tải nhìn từ trên xuống, đầu xe hướng lên (bắc); layer xoay theo heading
 *   puck    — vị trí xe đang chọn: chấm GPS xanh dương + halo nhạt; mũi tên hướng đi là ảnh SDF riêng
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
export type MapIconShape = "poi" | "badge" | "vehicle" | "puck" | "pin";

interface ThemeColor {
  light: string;
  dark: string;
}

/**
 * Màu trên bản đồ. Nhóm xe dùng màu đặc của bộ màu chuẩn (CM-01) nên trùng với nhãn trong bảng:
 * đang chạy xanh dương, sẵn sàng xanh lá, trễ đỏ, bảo dưỡng vàng, ngừng chạy xám. Địa điểm và dịch
 * vụ giữ màu dịu, cùng tông với bản đồ nền light-v11 / dark-v11.
 */
export const MAP_ICON_PALETTE = {
  moving: { light: "#1677FF", dark: "#4096FF" },
  available: { light: "#389E0D", dark: "#73D13D" },
  delayed: { light: "#CF1322", dark: "#FF7875" },
  maintenance: { light: "#FAAD14", dark: "#FFC53D" },
  inactive: { light: "#8C8C8C", dark: "#BFBFBF" },
  pickup: { light: "#2F7D5B", dark: "#5FBF92" },
  delivery: { light: "#B5473A", dark: "#E58A7E" },
  logistics: { light: "#4A6580", dark: "#9DB6D0" },
  industry: { light: "#8A6440", dark: "#CFAE88" },
  water: { light: "#2C7DA0", dark: "#7CC0DC" },
  rail: { light: "#66597F", dark: "#B2A6CC" },
  service: { light: "#5C6670", dark: "#AAB4BE" },
  danger: { light: "#B83A32", dark: "#E5867E" },
  warning: { light: "#B8741A", dark: "#E0A458" },
  /** Chấm vị trí GPS của xe đang chọn; cùng màu với đường đi. */
  location: { light: "#1677FF", dark: "#4096FF" },
} as const satisfies Record<string, ThemeColor>;

export type MapIconColorKey = keyof typeof MAP_ICON_PALETTE;

/** Màu đường đi của xe trên mọi bản đồ. */
export const MAP_ROUTE_COLOR = "#1677FF";

/** Màu halo / viền tách icon khỏi nền bản đồ (thay cho bóng đổ). */
export const MAP_ICON_HALO: ThemeColor = { light: "#FFFFFF", dark: "#15191E" };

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
  /** Xe mất tín hiệu: nền rỗng, viền đứt. */
  hollow?: boolean;
}

export const MAP_ICONS = {
  // Xe trong đội — id = "vehicle-" + trạng thái của DispatchMapVehicleStatus. Hình xe tự vẽ, không dùng glyph.
  "vehicle-in_use": { shape: "vehicle", color: "moving", label: "Xe đang chạy" },
  "vehicle-available": { shape: "vehicle", color: "available", label: "Xe sẵn sàng" },
  "vehicle-delayed": { shape: "vehicle", color: "delayed", label: "Xe trễ lịch" },
  "vehicle-maintenance": { shape: "vehicle", color: "maintenance", label: "Xe bảo dưỡng" },
  "vehicle-out_of_service": { shape: "vehicle", color: "inactive", label: "Xe ngừng hoạt động" },
  "vehicle-signal_lost": { shape: "vehicle", color: "inactive", label: "Mất tín hiệu", hollow: true },
  "vehicle-unknown": { shape: "vehicle", color: "inactive", label: "Chưa rõ trạng thái" },

  // Vị trí của xe đang chọn (chấm GPS)
  "vehicle-location": { shape: "puck", color: "location", label: "Vị trí xe đang chọn" },
  "vehicle-location-lost": { shape: "puck", color: "inactive", label: "Vị trí xe (mất GPS hoặc vị trí cũ)", hollow: true },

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
  vehicle: { width: 44, height: 44 },
  puck: { width: 34, height: 34 },
  pin: { width: 26, height: 35 },
};

/**
 * Độ phân giải ảnh nạp vào Mapbox (ảnh px trên mỗi CSS px). Xe tải nhiều chi tiết nhỏ, lại bị xoay và
 * phóng to theo zoom nên cần ảnh dày hơn các icon phẳng.
 */
export const MAP_ICON_PIXEL_RATIO: Record<MapIconShape, number> = {
  poi: 2,
  badge: 2,
  vehicle: 4,
  puck: 2,
  pin: 2,
};

/** Điểm neo khớp tọa độ: ghim neo ở mũi nhọn, còn lại neo giữa. */
export const MAP_ICON_ANCHOR: Record<MapIconShape, "center" | "bottom"> = {
  poi: "center",
  badge: "center",
  vehicle: "center",
  puck: "center",
  pin: "bottom",
};

/** Đổi trạng thái xe (dispatch map hoặc dashboard) sang id icon xe tải của đội xe. */
export function vehicleIconId(status: string | null | undefined): MapIconId {
  const normalized = status === "moving" ? "in_use" : status === "idle" ? "available" : status;
  const id = `vehicle-${normalized ?? "unknown"}`;
  return id in MAP_ICONS && MAP_ICONS[id as MapIconId].shape === "vehicle" ? (id as MapIconId) : "vehicle-unknown";
}

/** Chấm vị trí của xe đang chọn: xám khi mất GPS hoặc vị trí đã cũ, xanh dương khi còn tin cậy. */
export function vehicleLocationIconId(lost: boolean): MapIconId {
  return lost ? "vehicle-location-lost" : "vehicle-location";
}

/**
 * Xe đầu kéo kéo container nhìn từ trên xuống, đầu xe hướng lên; (c, c) là tâm xoay.
 * `outline` là đường bao để vẽ viền; `body` là xe đủ chi tiết: lốp, gương, kính, đèn, gân thùng.
 * Khối được tạo bằng các dải sáng / tối phẳng, không dùng gradient nên vẫn sắc khi thu nhỏ.
 */
function truckDrawing(c: number, paint: string, theme: MapTheme): { outline: string; body: string } {
  const rect = (x: number, y: number, w: number, h: number, rx: number, attrs = "") =>
    `<rect x="${c + x}" y="${c + y}" width="${w}" height="${h}" rx="${rx}"${attrs ? ` ${attrs}` : ""}/>`;
  /** Vẽ một chi tiết ở cả hai bên thân xe. */
  const pair = (x: number, y: number, w: number, h: number, rx: number, attrs = "") =>
    rect(-x - w, y, w, h, rx, attrs) + rect(x, y, w, h, rx, attrs);

  // Lốp và gương phải tách khỏi viền halo, vốn gần đen ở nền tối.
  const rubber = theme === "light" ? "#1B1F24" : "#6B7682";
  const cabPath =
    `M ${c - 5.8} ${c - 8.6} V ${c - 15.6} Q ${c - 5.6} ${c - 18.4} ${c - 3} ${c - 18.8} ` +
    `Q ${c} ${c - 19.3} ${c + 3} ${c - 18.8} Q ${c + 5.6} ${c - 18.4} ${c + 5.8} ${c - 15.6} V ${c - 8.6} Z`;
  const cab = `<path d="${cabPath}"/>`;
  const trailer = rect(-6.5, -6.6, 13, 25.6, 0.7);

  const ribs = Array.from({ length: 9 }, (_, index) => c - 3.8 + index * 2.5)
    .map((y) => `M ${c - 5.2} ${y} H ${c + 5.2}`)
    .join(" ");

  const body =
    // Khung gầm nối cabin với thùng, lốp ló ra hai bên.
    rect(-3, -9.5, 6, 4, 0.4, 'fill="#2B3138"') +
    `<g fill="${rubber}">${pair(5.4, -16, 1.3, 3.4, 0.5)}${pair(5.4, -10.6, 1.3, 3.2, 0.5)}` +
    `${pair(6, 8.4, 1.2, 3.1, 0.5)}${pair(6, 12.4, 1.2, 3.1, 0.5)}</g>` +
    // Gương chiếu hậu.
    `<g fill="${rubber}">${pair(5.6, -17.2, 1.9, 1.1, 0.4)}</g>` +
    // Cabin: thân, kính chắn gió, kính cửa, tấm hướng gió trên nóc, đèn pha.
    `<path d="${cabPath}" fill="${paint}"/>` +
    `<path d="M ${c - 4.6} ${c - 16.2} Q ${c} ${c - 18} ${c + 4.6} ${c - 16.2} L ${c + 3.9} ${c - 13.9} Q ${c} ${c - 14.8} ${c - 3.9} ${c - 13.9} Z" fill="#1F2D3A"/>` +
    `<path d="M ${c - 3.9} ${c - 16.1} Q ${c - 2.4} ${c - 16.7} ${c - 1} ${c - 16.8} L ${c - 1.8} ${c - 14.5} L ${c - 3.4} ${c - 14.2} Z" fill="#BBD3E6" fill-opacity="0.75"/>` +
    `<g fill="#1F2D3A">${pair(4.9, -13.4, 0.9, 2.3, 0.3)}</g>` +
    rect(-3.7, -12.9, 7.4, 3.7, 0.9, 'fill="#FFFFFF" fill-opacity="0.32"') +
    `<g fill="#FFF3C4">${pair(3, -18.6, 1.7, 0.9, 0.4)}</g>` +
    // Thùng container: thân, cạnh trái hứng sáng, cạnh phải tối, gân tôn, nẹp hai đầu, đèn hậu.
    rect(-6.5, -6.6, 13, 25.6, 0.7, `fill="${paint}"`) +
    rect(-6.5, -6.6, 1.3, 25.6, 0.5, 'fill="#FFFFFF" fill-opacity="0.38"') +
    rect(5.2, -6.6, 1.3, 25.6, 0.5, 'fill="#000000" fill-opacity="0.26"') +
    `<path d="${ribs}" fill="none" stroke="#000000" stroke-opacity="0.24" stroke-width="0.6"/>` +
    `<path d="${ribs}" transform="translate(0 0.65)" fill="none" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="0.6"/>` +
    rect(-6.5, -6.6, 13, 1.1, 0.5, 'fill="#000000" fill-opacity="0.22"') +
    rect(-6.5, 17.9, 13, 1.1, 0.5, 'fill="#000000" fill-opacity="0.32"') +
    `<g fill="#E5483D">${pair(3.9, 18.1, 2, 0.8, 0.2)}</g>`;

  return { outline: cab + trailer, body };
}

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
      // Xe tải nhìn từ trên xuống, nằm giữa khung vuông để xoay quanh tâm mà không bị cắt.
      // Viền halo + hairline thay cho bóng đổ, giống các icon còn lại.
      const { outline, body: truck } = truckDrawing(width / 2, color.light, theme);
      body =
        `<g fill="${hairline}" stroke="${hairline}" stroke-width="3.2" stroke-linejoin="round">${outline}</g>` +
        `<g fill="${halo}" stroke="${halo}" stroke-width="2.2" stroke-linejoin="round">${outline}</g>`;
      body += def.hollow
        ? `<g fill="${halo}" stroke="${color[theme]}" stroke-width="1.3" stroke-dasharray="2.6 2">${outline}</g>`
        : truck;
      break;
    }
    case "puck": {
      // Chấm GPS: halo nhạt + chấm đặc viền trắng, đúng tâm tọa độ. Mũi tên hướng đi là lớp riêng.
      const c = width / 2;
      const tone = color[theme];
      body =
        `<circle cx="${c}" cy="${c}" r="13" fill="${tone}" fill-opacity="0.18"/>` +
        `<circle cx="${c}" cy="${c}" r="13" fill="none" stroke="${tone}" stroke-opacity="0.35" stroke-width="1"/>` +
        `<circle cx="${c}" cy="${c}" r="8" fill="${hairline}"/>` +
        `<circle cx="${c}" cy="${c}" r="7.5" fill="#FFFFFF"/>` +
        (def.hollow
          ? `<circle cx="${c}" cy="${c}" r="4.6" fill="none" stroke="${tone}" stroke-width="1.6" stroke-dasharray="2.4 1.8"/>`
          : `<circle cx="${c}" cy="${c}" r="5.2" fill="${tone}"/>`);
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
          ? `<text x="${cx}" y="${cy + 4.2}" text-anchor="middle" font-family="DIN Pro, Roboto, Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${def.letter}</text>`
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

/** Mũi tên hướng đi của chấm vị trí (màu đen, nạp dạng SDF để tô lại). Cùng khung với chấm vị trí. */
export function buildVehicleHeadingSvg(pixelRatio = 1): BuiltMapIcon {
  const { width, height } = MAP_ICON_SIZE.puck;
  const c = width / 2;
  return {
    width: width * pixelRatio,
    height: height * pixelRatio,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width * pixelRatio}" height="${height * pixelRatio}" viewBox="0 0 ${width} ${height}">` +
      `<path d="M ${c} 0.8 L ${c + 5} 7.6 Q ${c} 5.9 ${c - 5} 7.6 Z" fill="#000000"/></svg>`,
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
