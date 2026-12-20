/** Chuyển Load sang dạng TmsShipmentView cho bản đồ, với xe lấy từ chuyến đã xác minh. */
import type { Load } from "@/types/loads/load.types";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { Trip } from "@/types/trips/trip.types";
import { toTmsShipment } from "@/utils/tms-flow/status";

/** Xe gắn với Load qua chuyến (Load → Trip → Truck), không qua assignedTruckId của Load. */
export function shipmentForTrip(load: Load, trip: Trip | null): TmsShipmentView {
  const view = toTmsShipment(load);
  delete view.assignedTruckId;
  delete view.assignedTruckNumber;
  if (!trip?.truckId) return view;
  return { ...view, assignedTruckId: trip.truckId, ...(trip.truckNumber ? { assignedTruckNumber: trip.truckNumber } : {}) };
}
