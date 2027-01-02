/** Phía đặt nhãn của các dấu trên bản đồ: dấu ở phần ba bên phải thì ghi nhãn sang trái để không bị cắt. */
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

export const markerClassOf = (points: readonly MapboxLngLat[]) => {
  const longitudes = points.map(([longitude]) => longitude);
  const west = longitudes.reduce((min, value) => Math.min(min, value), Infinity);
  const east = longitudes.reduce((max, value) => Math.max(max, value), -Infinity);
  return ([longitude]: MapboxLngLat, isQuiet = false) =>
    [
      "fleet-marker",
      isQuiet && "fleet-marker--quiet",
      longitude > west + ((east - west) * 2) / 3 && "fleet-marker--flip",
    ].filter(Boolean).join(" ");
};
