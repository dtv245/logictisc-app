/** Nhãn quãng đường, thời gian và thời điểm cập nhật trên bản đồ. */
/**
 * Định dạng khoảng cách mét sang chuỗi km tiếng Việt dễ đọc.
 */
export function formatVietnameseDistanceKm(distanceMeters?: number | null): string | null {
  if (typeof distanceMeters !== "number" || !Number.isFinite(distanceMeters) || distanceMeters <= 0) {
    return null;
  }
  const km = distanceMeters / 1000;
  if (km < 10) {
    const roundedOneDecimal = Math.round(km * 10) / 10;
    const text = Number.isInteger(roundedOneDecimal)
      ? String(roundedOneDecimal)
      : String(roundedOneDecimal).replace(".", ",");
    return `${text} km`;
  }
  return `${Math.round(km).toLocaleString("vi-VN")} km`;
}

/**
 * Định dạng thời gian giây sang chuỗi tiếng Việt dễ đọc (kèm "(ước tính)").
 */
export function formatVietnameseDurationEstimate(
  durationSeconds?: number | null,
  includeEstimateSuffix = true,
): string | null {
  if (typeof durationSeconds !== "number" || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return null;
  }
  const totalMinutes = Math.max(1, Math.round(durationSeconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let durationPart: string;
  if (hours === 0) {
    durationPart = `khoảng ${minutes} phút`;
  } else if (minutes === 0) {
    durationPart = `khoảng ${hours} giờ`;
  } else {
    durationPart = `khoảng ${hours} giờ ${minutes} phút`;
  }

  return includeEstimateSuffix ? `${durationPart} (ước tính)` : durationPart;
}

/**
 * Định dạng nhãn giữa tuyến: "128 km · khoảng 2 giờ 10 phút (ước tính)"
 */
export function formatVietnameseRouteBadge(
  distanceMeters?: number | null,
  durationSeconds?: number | null,
): string | null {
  const kmLabel = formatVietnameseDistanceKm(distanceMeters);
  const durationLabel = formatVietnameseDurationEstimate(durationSeconds, true);
  if (kmLabel && durationLabel) {
    return `${kmLabel} · ${durationLabel}`;
  }
  if (kmLabel) {
    return `${kmLabel} (ước tính)`;
  }
  return durationLabel;
}

/**
 * Định dạng thời gian cập nhật vị trí xe thành "HH:mm". Trả về null nếu không có hoặc không hợp lệ.
 */
export function formatVehicleUpdatedTimeLabel(updatedAt?: string | null): string | null {
  if (typeof updatedAt !== "string" || !updatedAt.trim()) {
    return null;
  }
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
