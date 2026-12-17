import { memo, useCallback } from "react";

import { ShipmentCard } from "@/components/tms-flow/ShipmentCard";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";

interface DispatchQueueItemProps {
  shipment: TmsShipmentView;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export const DispatchQueueItem = memo(function DispatchQueueItem({
  shipment,
  isSelected,
  onSelect,
}: DispatchQueueItemProps) {
  const handleClick = useCallback(() => onSelect(shipment.id), [onSelect, shipment.id]);
  return (
    <ShipmentCard
      compact
      onSelect={handleClick}
      selected={isSelected}
      shipment={shipment}
    />
  );
});
