import type { Address, GeoLocation } from "@/types/common.types";
import type { Load } from "@/types/loads/load.types";
import type { Truck } from "@/types/trucks/truck.types";
import type { TripResponse, TripStopType } from "@/types/trips/trip.dto";
import type { ISODateTime } from "@/types/api.types";

export type Trip = TripResponse;

export interface TripStop {
  id: string;
  type: TripStopType;
  tripId: string;
  order: number;
  arrivedAt?: ISODateTime | null;
  loadId: string;
  address: Address;
  location: GeoLocation;
}

export interface TripWithRelations extends Trip {
  truck?: Truck | null;
  stops?: TripStop[];
}

export interface TripStopWithRelations extends TripStop {
  load?: Load;
}
