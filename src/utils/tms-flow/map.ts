/** Route line of a load for the TMS maps. */

import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { NetworkRouteLine } from "@/types/dashboard/network-map.types";

export const toShipmentRouteLine = (
  shipment: TmsShipmentView | undefined,
  coordinates: readonly [number, number][] | null | undefined,
): NetworkRouteLine[] => {
  if (!shipment || !coordinates || coordinates.length < 2) return [];
  return [{
    id: `${shipment.id}-route`,
    coordinates: [...coordinates],
    isHighlighted: true,
    status: shipment.risk === "delayed" ? "delayed" : "normal",
  }];
};
