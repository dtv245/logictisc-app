/** Kế hoạch điểm dừng và ETA của chuyến (POST/DELETE /api/trips/{id}/loads, PUT /stops/order, GET /eta). */
import type { TripStopExecution } from "@/types/trips/trips.types";

export interface TripStopPlanView {
  tripId: string;
  tripVersion: number;
  stops: TripStopExecution[];
}

export interface AttachLoadToTripRequest {
  loadId: string;
  pickupAppointmentStart?: string | null;
  pickupAppointmentEnd?: string | null;
  deliveryAppointmentStart?: string | null;
  deliveryAppointmentEnd?: string | null;
  expectedVersion: number;
}

export interface ReorderTripStopsRequest {
  stopIds: string[];
  expectedVersion: number;
}

/** ACTUAL = đã đến thật; ROUTED = ước tính theo tuyến đường; UNAVAILABLE = không tính được. */
export type StopEtaSource = "ACTUAL" | "ROUTED" | "UNAVAILABLE" | string;

export interface StopEta {
  stopId: string;
  loadId?: string | null;
  type: string;
  order: number;
  status: string;
  etaSource: StopEtaSource;
  eta?: string | null;
  appointmentStart?: string | null;
  appointmentEnd?: string | null;
  lateMinutes?: number | null;
  travelSecondsFromPrevious?: number | null;
  distanceMetersFromPrevious?: number | null;
}

export interface TripEtaView {
  tripId: string;
  tripStatus: string;
  computedAt: string;
  provider?: string | null;
  providerProfile?: string | null;
  startSource?: string | null;
  serviceMinutesPerStop: number;
  limitations: string[];
  stops: StopEta[];
}
