/** ETA và sự cố của Load (GET /api/loads/{id}/eta, /exceptions). */

export interface LoadEtaView {
  loadId: string;
  tripId?: string | null;
  available: boolean;
  /** Ví dụ LOAD_NOT_ON_TRIP hoặc mã lỗi định tuyến. */
  unavailableReason?: string | null;
  computedAt: string;
  pickupEta?: string | null;
  pickupEtaSource?: string | null;
  deliveryEta?: string | null;
  deliveryEtaSource?: string | null;
  deliveryLateMinutes?: number | null;
  limitations: string[];
}

export const LOAD_EXCEPTION_TYPES = [
  "DELAY", "DAMAGE", "SHORTAGE", "OVERAGE", "REFUSED", "ACCIDENT", "BREAKDOWN", "WEATHER", "DOCUMENTATION", "OTHER",
] as const;
export type LoadExceptionType = (typeof LOAD_EXCEPTION_TYPES)[number];

export interface LoadExceptionView {
  id: string;
  loadId: string;
  type: LoadExceptionType | string;
  reason: string;
  occurredAt: string;
  resolved: boolean;
  resolvedAt?: string | null;
  resolution?: string | null;
  reportedById?: string | null;
  reportedByName?: string | null;
  createdAt: string;
}

export interface CreateLoadExceptionRequest {
  type: LoadExceptionType;
  reason: string;
  occurredAt?: string | null;
}
