/**
 * Trạng thái đội xe dùng chung cho tab Theo dõi xe (/tms/dispatch?tab=tracking)
 * và thẻ "Đội xe" trên Dashboard: ghép xe có tọa độ với lô đang chạy, lọc và đếm.
 */
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";

export type FleetFilter = "all" | "moving" | "risk" | "available";
export const parseFleetFilter = (v: string | null): FleetFilter =>
  v === "moving" || v === "risk" || v === "available" ? v : "all";

/** Lô đang chạy của từng xe; nếu một xe có nhiều lô thì ưu tiên lô đang vận chuyển. */
export const buildActiveLoadsByTruck = (
  shipments: readonly TmsShipmentView[],
): Map<string, TmsShipmentView> => {
  const map = new Map<string, TmsShipmentView>();
  for (const shipment of shipments) {
    const truckId = shipment.assignedTruckId;
    if (!truckId || shipment.status === "delivered" || shipment.status === "cancelled") {
      continue;
    }
    const existing = map.get(truckId);
    if (!existing) {
      map.set(truckId, shipment);
    } else if (existing.status !== "in_transit" && shipment.status === "in_transit") {
      map.set(truckId, shipment);
    }
  }
  return map;
};

export interface TruckWithLoad { truck: TruckResponse; load?: TmsShipmentView }

export const matchesFleetFilter = ({ truck, load }: TruckWithLoad, filter: FleetFilter): boolean =>
  filter === "all" ||
  (filter === "moving" && truck.status === "in_use") ||
  (filter === "available" && truck.status === "available") ||
  (filter === "risk" && load?.risk !== undefined && load.risk !== "none");

export const countFleetStatus = (
  items: readonly TruckWithLoad[],
): Record<FleetFilter, number> => {
  let moving = 0;
  let risk = 0;
  let available = 0;
  for (const { truck, load } of items) {
    if (truck.status === "in_use") moving += 1;
    if (truck.status === "available") available += 1;
    if (load?.risk !== undefined && load.risk !== "none") risk += 1;
  }
  return {
    all: items.length,
    moving,
    risk,
    available,
  };
};

/** Chỉ lấy xe có tọa độ, ghép với lô đang chạy của xe đó (nếu có). */
export const buildTrucksWithLoads = (
  trucks: readonly TruckResponse[],
  shipments: readonly TmsShipmentView[],
): TruckWithLoad[] => {
  const byTruck = buildActiveLoadsByTruck(shipments);
  return trucks
    .filter((t) => t.currentLocationLatitude != null && t.currentLocationLongitude != null)
    .map((truck) => ({ truck, load: byTruck.get(truck.id) }));
};
