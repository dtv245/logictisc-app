/** Vị trí xe tính từ tọa độ và các kho đã có tọa độ, vì backend chưa trả địa chỉ nơi xe đang đỗ. */
import { haversineDistanceMeters } from "@/utils/loads/loadPricing";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

const NEAR_KM = 3;
/** Xa hơn mức này thì tên kho không giúp gì cho người đọc. */
const FAR_KM = 100;

interface Place {
  latitude: number;
  longitude: number;
  name: string;
}

export type TruckPlace =
  | { kind: "away"; km: number; name: string }
  | { kind: "known" }
  | { kind: "near"; name: string }
  | { kind: "none" };

export const describeTruckPlace = (
  truck: { currentLocationLatitude?: number | null; currentLocationLongitude?: number | null },
  places: readonly Place[],
): TruckPlace => {
  const { currentLocationLatitude: latitude, currentLocationLongitude: longitude } = truck;
  if (!isValidCoordinatePair(latitude, longitude)) return { kind: "none" };

  let nearest: { km: number; name: string } | undefined;
  for (const place of places) {
    const km = haversineDistanceMeters({ latitude: Number(latitude), longitude: Number(longitude) }, place) / 1000;
    if (!nearest || km < nearest.km) nearest = { km, name: place.name };
  }
  if (!nearest || nearest.km > FAR_KM) return { kind: "known" };
  return nearest.km <= NEAR_KM ? { kind: "near", name: nearest.name } : { ...nearest, kind: "away" };
};
