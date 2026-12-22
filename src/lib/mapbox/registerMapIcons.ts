/**
 * Nạp bộ icon (mapIcons.ts) vào style Mapbox và cung cấp cấu hình layer dùng các icon đó.
 * Đổi style (light ↔ dark) sẽ xóa mọi ảnh đã nạp, nên installMapIcons nạp lại sau mỗi "style.load".
 */
import type {
  CircleLayerSpecification,
  ExpressionSpecification,
  Map as MapboxMap,
  SymbolLayerSpecification,
} from "mapbox-gl";

import {
  MAP_ICON_HALO,
  MAP_ICON_IDS,
  MAP_ICON_PALETTE,
  MAP_ICON_PIXEL_RATIO,
  MAP_ICONS,
  VEHICLE_HEADING_ICON,
  buildMapIconSvg,
  buildVehicleHeadingSvg,
  type MapIconId,
  type MapTheme,
} from "@/lib/mapbox/mapIcons";

export const MAP_ICON_PREFIX = "ceta-";
/** Ảnh mũi tên hướng đi (SDF). */
const HEADING_PIXEL_RATIO = MAP_ICON_PIXEL_RATIO.puck;
const iconPixelRatio = (id: MapIconId): number => MAP_ICON_PIXEL_RATIO[MAP_ICONS[id].shape];

/** Tên ảnh trong style Mapbox của một icon. */
export function mapIconImageId(id: MapIconId | typeof VEHICLE_HEADING_ICON): string {
  return `${MAP_ICON_PREFIX}${id}`;
}

/** Nhận diện style tối: dark-v11, navigation-night, hoặc Standard với lightPreset "night". */
export function detectMapTheme(map: MapboxMap): MapTheme {
  const name = map.getStyle?.()?.name?.toLowerCase() ?? "";
  if (name.includes("dark") || name.includes("night")) return "dark";
  try {
    const preset = map.getConfigProperty?.("basemap", "lightPreset");
    if (preset === "night" || preset === "dusk") return "dark";
  } catch {
    // Style không phải Standard
  }
  return "light";
}

function svgToImage(svg: string, width: number, height: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image(width, height);
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Không đọc được SVG icon bản đồ"));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function putImage(map: MapboxMap, name: string, image: HTMLImageElement, pixelRatio: number, sdf = false): void {
  if (map.hasImage(name)) {
    map.updateImage(name, image);
  } else {
    map.addImage(name, image, { pixelRatio, sdf });
  }
}

/**
 * Nạp (hoặc cập nhật theo theme) toàn bộ icon vào style hiện tại.
 * `isCurrent` (tùy chọn) được hỏi sau khi giải mã xong ảnh: trả về false thì bỏ qua, để một lần nạp cũ
 * (vd theme light, giải mã chậm) không ghi đè lên lần nạp mới hơn (theme dark).
 */
export async function registerMapIcons(
  map: MapboxMap,
  theme: MapTheme,
  ids: readonly MapIconId[] = MAP_ICON_IDS,
  isCurrent: () => boolean = () => true,
): Promise<void> {
  const heading = buildVehicleHeadingSvg(HEADING_PIXEL_RATIO);
  const [headingImage, ...images] = await Promise.all([
    svgToImage(heading.svg, heading.width, heading.height),
    ...ids.map((id) => {
      const built = buildMapIconSvg(id, theme, iconPixelRatio(id));
      return svgToImage(built.svg, built.width, built.height);
    }),
  ]);
  if (!isCurrent()) return;
  putImage(map, mapIconImageId(VEHICLE_HEADING_ICON), headingImage, HEADING_PIXEL_RATIO, true);
  ids.forEach((id, index) => putImage(map, mapIconImageId(id), images[index], iconPixelRatio(id)));
}

const ICON_ID_SET: ReadonlySet<string> = new Set(MAP_ICON_IDS);

/**
 * Ảnh trong suốt cùng kích thước (và cùng pixelRatio/sdf) với icon thật. Ảnh SVG được giải mã bất đồng bộ,
 * nên layer thêm ngay sau "style.load" sẽ đòi ảnh trước khi có; thêm ảnh giữ chỗ đồng bộ trong
 * "styleimagemissing" để Mapbox không cảnh báo "Image ... could not be loaded". putImage sau đó dùng
 * updateImage, vốn đòi đúng kích thước cũ — vì vậy ảnh giữ chỗ phải cùng kích thước.
 */
function addPlaceholderImage(map: MapboxMap, imageId: string): void {
  if (!imageId.startsWith(MAP_ICON_PREFIX) || map.hasImage(imageId)) return;
  const iconId = imageId.slice(MAP_ICON_PREFIX.length);
  const isHeading = iconId === VEHICLE_HEADING_ICON;
  if (!isHeading && !ICON_ID_SET.has(iconId)) return;
  const pixelRatio = isHeading ? HEADING_PIXEL_RATIO : iconPixelRatio(iconId as MapIconId);
  const { width, height } = isHeading
    ? buildVehicleHeadingSvg(pixelRatio)
    : buildMapIconSvg(iconId as MapIconId, "light", pixelRatio);
  map.addImage(
    imageId,
    { width, height, data: new Uint8Array(width * height * 4) },
    { pixelRatio, sdf: isHeading },
  );
}

/**
 * Gắn bộ icon vào map: nạp ngay nếu style đã sẵn sàng và nạp lại mỗi khi đổi style.
 * Trả về hàm hủy đăng ký (gọi trong cleanup của useEffect).
 */
export function installMapIcons(
  map: MapboxMap,
  getTheme: (map: MapboxMap) => MapTheme = detectMapTheme,
  onError: (error: unknown) => void = () => undefined,
): () => void {
  let disposed = false;
  let generation = 0;
  const load = () => {
    const current = ++generation;
    registerMapIcons(map, getTheme(map), MAP_ICON_IDS, () => !disposed && current === generation).catch(
      (error: unknown) => {
        // Map đã bị gỡ hoặc đã có lần nạp mới hơn: lỗi này không còn ý nghĩa.
        if (!disposed && current === generation) onError(error);
      },
    );
  };
  const handleMissing = (event: { id: string }) => {
    try {
      addPlaceholderImage(map, event.id);
    } catch (error) {
      onError(error);
    }
  };
  map.on("styleimagemissing", handleMissing);
  if (map.isStyleLoaded()) load();
  map.on("style.load", load);
  return () => {
    disposed = true;
    map.off("style.load", load);
    map.off("styleimagemissing", handleMissing);
  };
}

// ---------------------------------------------------------------------------
// Cấu hình layer dùng bộ icon. Feature cần có properties tương ứng (status, heading, kind, name...).
// ---------------------------------------------------------------------------

const imageExpr = (prefixProperty: string, field: string, fallback: MapIconId): ExpressionSpecification => [
  "coalesce",
  ["image", ["concat", `${MAP_ICON_PREFIX}${prefixProperty}`, ["get", field]]],
  ["image", mapIconImageId(fallback)],
];

const IS_SELECTED: ExpressionSpecification = ["boolean", ["get", "selected"], false];
/** GPS của xe không còn tin cậy: mất tín hiệu, hoặc vị trí có trước sự kiện mới nhất (giao hàng). */
const IS_LOCATION_LOST: ExpressionSpecification = [
  "any",
  ["==", ["get", "status"], "signal_lost"],
  ["boolean", ["get", "stale"], false],
];

/**
 * Mũi tên hướng đi quanh chấm vị trí của xe ĐANG CHỌN; đặt ngay trên vehicleLocationLayer.
 * Xe trong đội không cần mũi tên: chính hình xe tải đã xoay theo heading. Feature cần "heading" (độ).
 */
export function vehicleHeadingLayer(id: string, source: string, theme: MapTheme): SymbolLayerSpecification {
  return {
    id,
    type: "symbol",
    source,
    filter: [
      "all",
      ["!", ["has", "point_count"]],
      IS_SELECTED,
      ["has", "heading"],
      ["!", IS_LOCATION_LOST],
    ],
    layout: {
      "icon-image": mapIconImageId(VEHICLE_HEADING_ICON),
      "icon-rotate": ["get", "heading"],
      "icon-rotation-alignment": "map",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
    paint: {
      "icon-color": MAP_ICON_PALETTE.location[theme],
    },
  };
}

/** Xe không được chọn khi đang focus một xe: mờ, nằm dưới xe được chọn. */
export const DIMMED_VEHICLE_OPACITY = 0.25;

/**
 * Xe trong đội (trừ xe đang chọn): xe tải nhìn từ trên xuống theo "status"
 * (in_use | available | delayed | maintenance | out_of_service | signal_lost | unknown),
 * xoay theo "heading" và nằm phẳng trên mặt bản đồ. Không có nhãn: biển số chỉ hiện khi chọn xe.
 */
export function vehicleIconLayer(id: string, source: string): SymbolLayerSpecification {
  return {
    id,
    type: "symbol",
    source,
    filter: ["all", ["!", ["has", "point_count"]], ["!", IS_SELECTED]],
    layout: {
      "icon-image": imageExpr("vehicle-", "status", "vehicle-unknown"),
      // Nhìn toàn quốc: xe gọn để không che nhau; lại gần: xe lớn dần để thấy rõ chi tiết.
      "icon-size": ["interpolate", ["linear"], ["zoom"], 5, 0.75, 10, 0.95, 14, 1.2, 17, 1.6],
      // Mất tín hiệu thì hướng đi không còn đúng: xe đứng thẳng.
      "icon-rotate": ["case", ["==", ["get", "status"], "signal_lost"], 0, ["coalesce", ["get", "heading"], 0]],
      "icon-rotation-alignment": "map",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
      "symbol-sort-key": ["case", ["boolean", ["get", "dimmed"], false], 0, 1],
    },
    paint: {
      "icon-opacity": [
        "case",
        ["boolean", ["get", "dimmed"], false],
        DIMMED_VEHICLE_OPACITY,
        ["==", ["get", "status"], "out_of_service"],
        0.75,
        1,
      ],
    },
  };
}

/**
 * Vị trí của xe đang chọn: chấm GPS (xanh dương, hoặc xám khi mất GPS / vị trí cũ) neo đúng tâm
 * tọa độ, kèm biển số bên dưới. Nhãn dịch bằng text-offset nên không làm lệch vị trí chấm.
 */
export function vehicleLocationLayer(id: string, source: string, theme: MapTheme): SymbolLayerSpecification {
  return {
    id,
    type: "symbol",
    source,
    filter: ["all", ["!", ["has", "point_count"]], IS_SELECTED],
    layout: {
      "icon-image": [
        "case",
        IS_LOCATION_LOST,
        mapIconImageId("vehicle-location-lost"),
        mapIconImageId("vehicle-location"),
      ],
      "icon-anchor": "center",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
      "text-field": ["get", "plate"],
      "text-size": 12,
      "text-offset": [0, 1.35],
      "text-anchor": "top",
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": theme === "light" ? "#1F2933" : "#E4E9EE",
      "text-halo-color": MAP_ICON_HALO[theme],
      "text-halo-width": 1.6,
    },
  };
}

/** Cụm xe: vòng tròn dịu, viền mảnh, không bóng. Đi kèm vehicleClusterCountLayer. */
export function vehicleClusterLayer(id: string, source: string, theme: MapTheme): CircleLayerSpecification {
  return {
    id,
    type: "circle",
    source,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": MAP_ICON_PALETTE.logistics.light,
      "circle-opacity": 0.92,
      "circle-radius": ["step", ["get", "point_count"], 14, 10, 17, 50, 21],
      "circle-stroke-color": MAP_ICON_HALO[theme],
      "circle-stroke-width": 2,
    },
  };
}

export function vehicleClusterCountLayer(id: string, source: string): SymbolLayerSpecification {
  return {
    id,
    type: "symbol",
    source,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-size": 12,
      "text-allow-overlap": true,
    },
    paint: { "text-color": "#FFFFFF" },
  };
}

/**
 * Cơ sở, dịch vụ, sự cố, điểm dừng: feature có "icon" = id trong MAP_ICONS (vd "facility-port")
 * và "name" để hiện nhãn cạnh icon như POI của Mapbox.
 */
export function placeIconLayer(id: string, source: string, theme: MapTheme): SymbolLayerSpecification {
  const textColor: ExpressionSpecification = [
    "match",
    ["get", "icon"],
    ...MAP_ICON_IDS.flatMap((iconId) => [iconId, MAP_ICON_PALETTE[MAP_ICONS[iconId].color][theme]]),
    MAP_ICON_PALETTE.service[theme],
  ] as unknown as ExpressionSpecification;
  return {
    id,
    type: "symbol",
    source,
    layout: {
      "icon-image": imageExpr("", "icon", "facility-warehouse"),
      "icon-anchor": ["case", ["==", ["slice", ["get", "icon"], 0, 5], "stop-"], "bottom", "center"],
      "icon-allow-overlap": ["step", ["zoom"], false, 13, true],
      "text-field": ["coalesce", ["get", "name"], ""],
      "text-size": ["interpolate", ["linear"], ["zoom"], 10, 10.5, 16, 12.5],
      "text-variable-anchor": ["left", "right", "top"],
      "text-radial-offset": 1.05,
      "text-justify": "auto",
      "text-optional": true,
      "text-max-width": 9,
    },
    paint: {
      "text-color": textColor,
      "text-halo-color": MAP_ICON_HALO[theme],
      "text-halo-width": 1.3,
      "text-halo-blur": 0.4,
    },
  };
}
