import type { Address, GeoLocation } from "@/types/common.types";
import type { ISODateTime } from "@/types/api.types";

/** Open CORE vocabulary follows the verified schema; commands still reject unknown state. */
export type TripStatus = string;
export type TripStopType = "pickup" | "delivery" | "break" | "terminal";

/** Flat TripView projection from the verified handoff; UI presentation does not add wire fields. */
export interface TripResponse {
  actualDistanceMiles?: number | null;
  cancelledAt?: string | null;
  completedAt?: string | null;
  createdAt?: string | null;
  dispatchedAt?: string | null;
  emptyMiles?: number | null;
  id: string;
  loadedMiles?: number | null;
  name: string;
  number: number;
  plannedDistanceMiles?: number | null;
  status: string;
  totalDistance: number;
  truckId?: string | null;
  truckNumber?: string | null;
  version?: number | null;
}

export interface TripStopResponse {
  id: string;
  type: TripStopType;
  tripId: string;
  order: number;
  arrivedAt?: ISODateTime | null;
  loadId: string;
  address: Address;
  location: GeoLocation;
}

export type { CreateTripRequest, UpdateTripRequest } from "@/types/handoff.generated";
