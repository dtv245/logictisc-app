/**
 * Ước lượng khoảng cách (mét / km) và danh mục loại dịch vụ của Load.
 * Không tính tiền: cước phí do backend tính (POST /api/rating/quote).
 *
 * Hàm thuần, không gọi mạng hay React hook để dễ test và tái sử dụng giữa
 * LoadForm, LoadRoutePricingPanel và LoadSummaryPanel.
 */
import { isUsableCoordinate, type GeoCoordinate } from "@/utils/routeEstimate";

export const METERS_PER_MILE = 1609.344;
export const EARTH_RADIUS_METERS = 6_371_000;
/** Hệ số đường bộ so với đường chim bay khi không gọi được OSRM. */
export const ROAD_CIRCUITY_FACTOR = 1.25;
/**
 * Loại dịch vụ của Load (`type`, chuỗi tự do ở backend). Frontend KHÔNG giữ đơn giá:
 * giá do backend tính qua POST /api/rating/quote theo bảng giá (rate rule) của tenant.
 */
export type LoadServiceType = "STANDARD" | "EXPEDITED" | "REEFER" | "FLATBED";

export const LOAD_SERVICE_TYPES: ReadonlyArray<{ code: LoadServiceType; label: string; description: string }> = [
  { code: "STANDARD", label: "Tiêu chuẩn", description: "Vận chuyển hàng khô tiêu chuẩn" },
  { code: "EXPEDITED", label: "Hỏa tốc", description: "Ưu tiên giao nhanh, chạy thẳng" },
  { code: "REEFER", label: "Hàng lạnh", description: "Container bảo ôn / kiểm soát nhiệt độ" },
  { code: "FLATBED", label: "Xe sàn phẳng", description: "Hàng quá khổ, vật liệu, thiết bị" },
];

export interface DistanceEstimateDetails {
  distanceMeters: number;
  distanceKm: number;
  distanceMiles: number;
  durationMinutes: number;
  source: "osrm" | "fallback";
}


const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Khoảng cách đường chim bay (mét) giữa hai tọa độ bằng công thức Haversine. */
export const haversineDistanceMeters = (
  origin: GeoCoordinate,
  destination: GeoCoordinate,
): number => {
  if (!isUsableCoordinate(origin) || !isUsableCoordinate(destination)) return 0;

  const dLat = toRadians(destination.latitude - origin.latitude);
  const dLon = toRadians(destination.longitude - origin.longitude);
  const lat1 = toRadians(origin.latitude);
  const lat2 = toRadians(destination.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
};

export const metersToDistanceDetails = (
  distanceMeters: number,
  durationMinutes: number,
  source: "osrm" | "fallback",
): DistanceEstimateDetails => {
  const safeMeters = Math.max(0, Math.round(distanceMeters));
  const distanceKm = Math.round((safeMeters / 1000) * 100) / 100;
  const rawMiles = Math.round((safeMeters / METERS_PER_MILE) * 10) / 10;
  const distanceMiles = safeMeters > 0 ? Math.max(0.1, rawMiles) : 0;

  return {
    distanceMeters: safeMeters,
    distanceKm,
    distanceMiles,
    durationMinutes: Math.max(0, Math.round(durationMinutes)),
    source,
  };
};

/** Ước lượng quãng đường bộ dự phòng (mét / km / dặm) khi OSRM không khả dụng. */
export const estimateRoadDistanceFallback = (
  origin: GeoCoordinate | null | undefined,
  destination: GeoCoordinate | null | undefined,
): DistanceEstimateDetails | null => {
  if (!isUsableCoordinate(origin) || !isUsableCoordinate(destination)) return null;
  const straightMeters = haversineDistanceMeters(origin, destination);
  if (straightMeters <= 0) return null;

  const estimatedMeters = Math.round(straightMeters * ROAD_CIRCUITY_FACTOR);
  // Tốc độ trung bình xe tải đường trường ~65 km/h
  const durationMinutes = Math.max(1, Math.round((estimatedMeters / 1000 / 65) * 60));
  return metersToDistanceDetails(estimatedMeters, durationMinutes, "fallback");
};

/** Định dạng khoảng cách rõ ràng theo mét (< 1 km) hoặc km kèm mét (>= 1 km). */
export const formatEstimatedDistance = (distanceMeters: number): string => {
  const safeMeters = Math.max(0, Math.round(distanceMeters));
  if (safeMeters < 1000) {
    return `${safeMeters.toLocaleString("vi-VN")} m`;
  }
  const km = safeMeters / 1000;
  const formattedKm = km.toLocaleString("vi-VN", {
    maximumFractionDigits: km < 10 ? 2 : 1,
  });
  return `${formattedKm} km (${safeMeters.toLocaleString("vi-VN")} m)`;
};
