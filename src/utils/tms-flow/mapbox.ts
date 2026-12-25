import type {
  DispatchMapVehicleInput,
  DispatchMapVehiclePoint,
  DispatchMapVehicleStatus,
  MapboxCoordinatePoint,
  MapboxLngLat,
} from "@/types/tms-flow/mapbox.types";

/**
 * Ngưỡng mặc định coi xe bị mất tín hiệu GPS (phút).
 * Lưu ý: Hằng số này đang để mặc định 15 phút (chưa chốt chính thức từ nghiệp vụ).
 */
export const VEHICLE_SIGNAL_LOSS_THRESHOLD_MINUTES = 15;

/**
 * Ngưỡng số lượng xe để chuyển sang chế độ gom cụm (clustering) trên GeoJSON source.
 */
export const VEHICLE_CLUSTER_THRESHOLD = 30;

export interface MapboxTokenValidation {
  valid: boolean;
  token: string | null;
  reason?: "missing" | "secret_token_forbidden" | "invalid_prefix";
}

/**
 * Kiểm tra token Mapbox: chỉ chấp nhận public token bắt đầu bằng `pk.`.
 * Tuyệt đối từ chối secret token `sk.` ở frontend.
 */
export function validateMapboxPublicToken(rawToken?: string | null): MapboxTokenValidation {
  const trimmed = typeof rawToken === "string" ? rawToken.trim() : "";
  if (!trimmed) {
    return { valid: false, token: null, reason: "missing" };
  }
  if (trimmed.startsWith("sk.")) {
    return { valid: false, token: null, reason: "secret_token_forbidden" };
  }
  if (!trimmed.startsWith("pk.")) {
    return { valid: false, token: null, reason: "invalid_prefix" };
  }
  return { valid: true, token: trimmed };
}

/**
 * Xác minh cặp tọa độ (lat, lng) hợp lệ và không phải điểm (0, 0) rỗng.
 */
export function isValidCoordinatePair(lat?: number | null, lng?: number | null): boolean {
  if (typeof lat !== "number" || typeof lng !== "number") {
    return false;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return false;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return false;
  }
  if (lat === 0 && lng === 0) {
    return false;
  }
  return true;
}

/**
 * Đảm bảo đầu/cuối của tuyến đường bám chính xác vào tọa độ điểm A và điểm B
 * (tránh khoảng hở vài chục mét khi Directions API snap vào tim đường gần nhất).
 */
export function anchorRouteToStops(
  coordinates: readonly MapboxLngLat[],
  pickup?: { lat?: number | null; lng?: number | null } | null,
  delivery?: { lat?: number | null; lng?: number | null } | null,
): MapboxLngLat[] {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return [...(coordinates ?? [])];
  }

  const anchored: MapboxLngLat[] = [...coordinates];
  const EPSILON = 1e-6;

  if (pickup && isValidCoordinatePair(pickup.lat, pickup.lng)) {
    const startPoint: MapboxLngLat = [pickup.lng as number, pickup.lat as number];
    const [firstLng, firstLat] = anchored[0];
    if (Math.abs(firstLng - startPoint[0]) > EPSILON || Math.abs(firstLat - startPoint[1]) > EPSILON) {
      anchored.unshift(startPoint);
    }
  }

  if (delivery && isValidCoordinatePair(delivery.lat, delivery.lng)) {
    const endPoint: MapboxLngLat = [delivery.lng as number, delivery.lat as number];
    const [lastLng, lastLat] = anchored[anchored.length - 1];
    if (Math.abs(lastLng - endPoint[0]) > EPSILON || Math.abs(lastLat - endPoint[1]) > EPSILON) {
      anchored.push(endPoint);
    }
  }

  return anchored;
}

/**
 * Làm tròn tọa độ (mặc định 5 chữ số thập phân ~ 1.1m) để dùng làm query key ổn định.
 */
export function roundCoordinateForCache(value: number, decimals = 5): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Tạo khóa cache ổn định theo thứ tự [originLng, originLat, destLng, destLat].
 */
export function buildMapboxRouteCacheKey(
  origin?: MapboxCoordinatePoint | null,
  destination?: MapboxCoordinatePoint | null,
  decimals = 5,
): [number, number, number, number] | null {
  if (
    !origin ||
    !destination ||
    !isValidCoordinatePair(origin.lat, origin.lng) ||
    !isValidCoordinatePair(destination.lat, destination.lng)
  ) {
    return null;
  }
  return [
    roundCoordinateForCache(origin.lng, decimals),
    roundCoordinateForCache(origin.lat, decimals),
    roundCoordinateForCache(destination.lng, decimals),
    roundCoordinateForCache(destination.lat, decimals),
  ];
}

/**
 * Tìm điểm giữa tuyến (midpoint) theo chiều dài đoạn đường để đặt nhãn khoảng cách/thời gian.
 */
export function getRouteMidpointLngLat(coordinates: MapboxLngLat[]): MapboxLngLat | null {
  if (!Array.isArray(coordinates) || coordinates.length === 0) {
    return null;
  }
  if (coordinates.length === 1) {
    return coordinates[0];
  }

  const segmentLengths: number[] = [];
  let totalLength = 0;

  for (let i = 0; i < coordinates.length - 1; i += 1) {
    const [lng1, lat1] = coordinates[i];
    const [lng2, lat2] = coordinates[i + 1];
    const dx = lng2 - lng1;
    const dy = lat2 - lat1;
    const segLen = Math.hypot(dx, dy);
    segmentLengths.push(segLen);
    totalLength += segLen;
  }

  if (totalLength <= 0) {
    return coordinates[Math.floor(coordinates.length / 2)];
  }

  const halfLength = totalLength / 2;
  let accumulated = 0;

  for (let i = 0; i < segmentLengths.length; i += 1) {
    const segLen = segmentLengths[i];
    if (accumulated + segLen >= halfLength && segLen > 0) {
      const ratio = (halfLength - accumulated) / segLen;
      const [lng1, lat1] = coordinates[i];
      const [lng2, lat2] = coordinates[i + 1];
      return [lng1 + (lng2 - lng1) * ratio, lat1 + (lat2 - lat1) * ratio];
    }
    accumulated += segLen;
  }

  return coordinates[Math.floor(coordinates.length / 2)];
}

/**
 * Giữ nguyên trạng thái vận hành từ TruckResponse. Chỉ đánh dấu mất tín hiệu
 * khi có thời điểm cập nhật GPS riêng và timestamp đã quá ngưỡng hiển thị.
 */
export function resolveVehicleMapStatus(
  vehicle: DispatchMapVehicleInput,
  nowMs = Date.now(),
  thresholdMinutes = VEHICLE_SIGNAL_LOSS_THRESHOLD_MINUTES,
): DispatchMapVehicleStatus {
  const rawTimestamp = vehicle.locationUpdatedAt ?? null;
  if (typeof rawTimestamp === "string" && rawTimestamp.trim() !== "") {
    const parsedMs = Date.parse(rawTimestamp);
    if (Number.isFinite(parsedMs)) {
      const ageMinutes = (nowMs - parsedMs) / 60_000;
      if (ageMinutes > thresholdMinutes) {
        return "signal_lost";
      }
    }
  }

  const status = (vehicle.status ?? "").toLowerCase();
  if (
    status === "available" ||
    status === "in_use" ||
    status === "maintenance" ||
    status === "out_of_service"
  ) {
    return status;
  }
  return "unknown";
}

/**
 * Lọc và chuẩn hóa danh sách xe chỉ giữ những xe có tọa độ thật hợp lệ.
 * Tuyệt đối không tự sinh hay suy đoán tọa độ cho xe thiếu dữ liệu.
 */
export function normalizeDispatchMapVehicles(
  vehicles: DispatchMapVehicleInput[],
  assignedTruckId?: string | null,
  assignedTruckNumber?: string | null,
  nowMs = Date.now(),
): DispatchMapVehiclePoint[] {
  if (!Array.isArray(vehicles) || vehicles.length === 0) {
    return [];
  }

  const normalizedAssignedNumber = assignedTruckNumber?.trim().toLowerCase() ?? null;
  const result: DispatchMapVehiclePoint[] = [];

  for (const vehicle of vehicles) {
    const lat = vehicle.currentLocationLatitude;
    const lng = vehicle.currentLocationLongitude;
    if (!isValidCoordinatePair(lat, lng)) {
      continue;
    }

    const rawHeading = vehicle.heading ?? vehicle.bearing ?? null;
    const heading =
      typeof rawHeading === "number" && Number.isFinite(rawHeading) && rawHeading >= 0 && rawHeading <= 360
        ? rawHeading
        : null;

    const speedKmh =
      typeof vehicle.speedKmh === "number" && Number.isFinite(vehicle.speedKmh) && vehicle.speedKmh >= 0
        ? vehicle.speedKmh
        : null;

    const isAssignedById = Boolean(assignedTruckId && vehicle.id === assignedTruckId);
    const isAssignedByNumber = Boolean(
      normalizedAssignedNumber &&
        (vehicle.number?.trim().toLowerCase() === normalizedAssignedNumber ||
          vehicle.licensePlate?.trim().toLowerCase() === normalizedAssignedNumber),
    );

    const licensePlate = (vehicle.licensePlate?.trim() || vehicle.number?.trim() || vehicle.id).trim();

    result.push({
      id: vehicle.id,
      truckNumber: vehicle.number,
      licensePlate,
      driverName: vehicle.mainDriverName?.trim() || null,
      lat: lat as number,
      lng: lng as number,
      rawStatus: vehicle.status ?? null,
      displayStatus: resolveVehicleMapStatus(vehicle, nowMs),
      heading,
      speedKmh,
      updatedAt: vehicle.locationUpdatedAt ?? null,
      isAssignedToSelectedLoad: isAssignedById || isAssignedByNumber,
    });
  }

  return result;
}
