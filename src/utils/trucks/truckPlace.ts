/** Vị trí xe tính từ tọa độ và các kho đã có tọa độ, vì backend chưa trả địa chỉ nơi xe đang đỗ. */
import { haversineDistanceMeters } from "@/utils/loads/loadPricing";
import { isStatus } from "@/utils/status/statusMatch";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

const NEAR_KM = 3;
/** Xa hơn mức này thì tên kho không giúp gì cho người đọc. */
const FAR_KM = 100;

interface Place {
  latitude: number;
  longitude: number;
  name: string;
}

interface Located {
  currentLocationLatitude?: number | null;
  currentLocationLongitude?: number | null;
}

export type TruckPlace =
  | { kind: "away"; km: number; name: string }
  | { kind: "known" }
  | { kind: "near"; name: string }
  | { kind: "none" };

const nearestPlace = <T extends Omit<Place, "name">>(
  { currentLocationLatitude: latitude, currentLocationLongitude: longitude }: Located,
  places: readonly T[],
): { km: number; place: T } | undefined => {
  let nearest: { km: number; place: T } | undefined;
  for (const place of places) {
    const km = haversineDistanceMeters({ latitude: Number(latitude), longitude: Number(longitude) }, place) / 1000;
    if (!nearest || km < nearest.km) nearest = { km, place };
  }
  return nearest;
};

const hasPosition = (truck: Located): boolean =>
  isValidCoordinatePair(truck.currentLocationLatitude, truck.currentLocationLongitude);

export const describeTruckPlace = (truck: Located, places: readonly Place[]): TruckPlace => {
  if (!hasPosition(truck)) return { kind: "none" };
  const nearest = nearestPlace(truck, places);
  if (!nearest || nearest.km > FAR_KM) return { kind: "known" };
  const { km, place: { name } } = nearest;
  return km <= NEAR_KM ? { kind: "near", name } : { kind: "away", km, name };
};

/** Xe không chạy chuyến và ở gần kho nào nhất thì coi là đang đỗ ở kho đó; khóa là id của kho. */
export const parkedTrucks = <T extends Located & { status?: string | null }>(
  trucks: readonly T[],
  places: readonly (Omit<Place, "name"> & { id: string })[],
): ReadonlyMap<string, readonly T[]> => {
  const parked = new Map<string, T[]>();
  for (const truck of trucks) {
    if (!hasPosition(truck) || isStatus(truck.status, "in_use")) continue;
    const nearest = nearestPlace(truck, places);
    if (!nearest || nearest.km > NEAR_KM) continue;
    parked.set(nearest.place.id, [...(parked.get(nearest.place.id) ?? []), truck]);
  }
  return parked;
};
