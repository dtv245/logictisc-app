/** Ghép xe với chuyến đang chạy, xếp thứ tự, lọc và chia đường đi thành phần đã đi, phần còn lại. */
import type { FleetFilter, FleetRoute, FleetState, FleetVehicle, TripPlan } from "@/types/tms-flow/fleet.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import { haversineDistanceMeters } from "@/utils/loads/loadPricing";
import type { GeoCoordinate } from "@/utils/geo/routeEstimate";
import { searchableText } from "@/utils/crud/searchableText";
import { isStatus } from "@/utils/status/statusMatch";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";
import { describeTripSituation } from "@/utils/trips/tripSituation";
import { truckPlate } from "@/utils/trucks/truckDisplay";

/** Xe cách đường đi quá xa thì không chia được phần đã đi. */
const OFF_ROUTE_METERS = 5_000;

const STATE_ORDER: Record<FleetState, number> = { late: 0, running: 1, available: 2, maintenance: 3, stopped: 4 };

const EMPTY_PLAN: TripPlan = { etas: [], stops: [] };

/** Tình trạng của xe khi chưa tính tới chuyến. */
export const truckState = (truck: TruckResponse): FleetState => {
  if (isStatus(truck.status, "in_use")) return "running";
  if (isStatus(truck.status, "available")) return "available";
  return isStatus(truck.status, "maintenance") ? "maintenance" : "stopped";
};

const groupOf = (state: FleetState): FleetVehicle["group"] => {
  if (state === "late" || state === "running") return "running";
  return state === "available" ? "free" : "stopped";
};

/** Toạ độ theo thứ tự của bản đồ; thiếu hoặc sai thì trả `null`. */
export const lngLat = (latitude?: number | null, longitude?: number | null): MapboxLngLat | null =>
  isValidCoordinatePair(latitude, longitude) ? [Number(longitude), Number(latitude)] : null;

/** Xe trễ đứng đầu, rồi xe đang chạy, xe trống, xe ngừng; xe chưa có vị trí nằm cuối. */
export const buildFleet = (
  trucks: readonly TruckResponse[],
  trips: readonly Trip[],
  plans: Readonly<Record<string, TripPlan>>,
): FleetVehicle[] => {
  const tripByTruck = new Map<string, Trip>();
  for (const trip of trips) {
    const truckId = trip.truckId ?? "";
    // Một xe có nhiều chuyến mở thì lấy chuyến đang chạy, không lấy chuyến mới phát lệnh.
    if (!tripByTruck.has(truckId) || isStatus(trip.status, "in_progress")) tripByTruck.set(truckId, trip);
  }

  return trucks
    .map((truck): FleetVehicle => {
      const trip = tripByTruck.get(truck.id);
      const { etas, serviceMinutes, stops } = (trip && plans[String(trip.id)]) ?? EMPTY_PLAN;
      const situation = describeTripSituation(stops, etas);
      const openState = situation.lateMinutes === null ? "running" : "late";
      const state = trip ? openState : truckState(truck);
      return {
        etas,
        group: groupOf(state),
        plate: truckPlate(truck),
        position: lngLat(truck.currentLocationLatitude, truck.currentLocationLongitude),
        serviceMinutes,
        situation,
        state,
        stops,
        trip,
        truck,
      };
    })
    .sort((left, right) =>
      Number(left.position === null) - Number(right.position === null)
      || STATE_ORDER[left.state] - STATE_ORDER[right.state]
      || left.plate.localeCompare(right.plate));
};

export const countFleet = (vehicles: readonly FleetVehicle[]): Record<FleetFilter, number> => {
  const counts = { all: vehicles.length, free: 0, running: 0, stopped: 0 };
  for (const { group } of vehicles) counts[group] += 1;
  return counts;
};

/** Địa chỉ cũ ghi `moving`, `risk`, `available`. */
export const parseFleetFilter = (value: string | null): FleetFilter => {
  if (value === "running" || value === "moving" || value === "risk") return "running";
  if (value === "free" || value === "available") return "free";
  return value === "stopped" ? "stopped" : "all";
};

export const filterFleet = (vehicles: readonly FleetVehicle[], filter: FleetFilter, query: string): FleetVehicle[] => {
  const wanted = searchableText(query.trim());
  return vehicles.filter(({ group, plate, trip, truck }) =>
    (filter === "all" || group === filter)
    && (!wanted
      || [plate, truck.number, truck.mainDriverName, trip?.number, trip?.name]
        .some((value) => value != null && searchableText(String(value)).includes(wanted))));
};

export const locatedStops = (stops: readonly TripStopExecution[]) =>
  stops.flatMap((stop) => {
    const point = lngLat(stop.latitude, stop.longitude);
    return point ? [{ point, stop }] : [];
  });

const coordinate = ([longitude, latitude]: MapboxLngLat): GeoCoordinate => ({ latitude, longitude });

const lengthOf = (line: readonly MapboxLngLat[]): number =>
  line.slice(1).reduce((sum, point, index) => sum + haversineDistanceMeters(coordinate(line[index]), coordinate(point)), 0);

/** `path` là đường bộ qua các điểm dừng; thiếu thì nối thẳng các điểm và không tính số km. */
export const splitFleetRoute = (
  { position, situation, stops }: Pick<FleetVehicle, "position" | "situation" | "stops">,
  path: { coordinates: MapboxLngLat[]; km: number } | null,
): FleetRoute | null => {
  const line = path?.coordinates ?? locatedStops(stops).map(({ point }) => point);
  if (line.length < 2) return null;
  const isReference = path === null;
  const whole: FleetRoute = { done: [], isReference, remaining: line, remainingKm: null, totalKm: path?.km ?? null };

  // Chưa rời điểm đầu thì cả tuyến còn ở phía trước.
  if (situation.doneCount === 0) return { ...whole, remainingKm: whole.totalKm };
  if (!situation.nextStop) return { ...whole, done: line, remaining: [], remainingKm: path ? 0 : null };
  if (!position || isReference) return whole;

  const distances = line.map((point) => haversineDistanceMeters(coordinate(point), coordinate(position)));
  const nearest = distances.indexOf(Math.min(...distances));
  if (distances[nearest] > OFF_ROUTE_METERS) return whole;

  const done = [...line.slice(0, nearest + 1), position];
  const remaining = [position, ...line.slice(nearest + 1)];
  const doneLength = lengthOf(done);
  const remainingLength = lengthOf(remaining);
  return {
    done,
    isReference,
    remaining,
    remainingKm: (path.km * remainingLength) / (doneLength + remainingLength),
    totalKm: path.km,
  };
};

/** Hàng đang ở trên xe: đã rời điểm lấy và chưa rời điểm giao. */
export const loadIdsOnBoard = (stops: readonly TripStopExecution[]): Set<string> => {
  const onBoard = new Set<string>();
  for (const stop of stops) {
    if (!stop.loadId || !isStatus(stop.status, "departed")) continue;
    if (stop.type.toUpperCase().includes("DELIVERY")) onBoard.delete(stop.loadId);
    else onBoard.add(stop.loadId);
  }
  return onBoard;
};
