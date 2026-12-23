import { Truck as TruckIcon } from "lucide-react";
import { memo, useCallback } from "react";

import { StatusTag } from "@/components/ui/StatusTag";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { riskMeta } from "@/utils/tms-flow/presentation";
import { truckStatusLabel } from "@/utils/tms-flow/truckLabels";

interface LiveVehicleItemProps {
  truck: TruckResponse;
  load?: TmsShipmentView;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export const LiveVehicleItem = memo(function LiveVehicleItem({
  truck,
  load,
  isSelected,
  onSelect,
}: LiveVehicleItemProps) {
  const handleClick = useCallback(() => onSelect(truck.id), [onSelect, truck.id]);
  const statusTone =
    truck.status === "in_use"
      ? "processing"
      : truck.status === "available"
      ? "success"
      : "neutral";

  return (
    <button
      aria-pressed={isSelected}
      className={`tms-live-vehicle${isSelected ? " is-selected" : ""}`}
      key={truck.id}
      onClick={handleClick}
      type="button"
    >
      <span className="tms-live-vehicle__icon"><TruckIcon size={17} aria-hidden="true" /></span>
      <span className="tms-live-vehicle__content">
        <strong>{truck.number}</strong>
        <small>{truck.mainDriverName ?? "Chưa có tên tài xế"}</small>
        <span className="tms-live-vehicle__meta">
          {load ? `#${load.number} · ${load.originCity} → ${load.destinationCity}` : "Chưa có lô hàng đang chạy được liên kết"}
        </span>
        {load?.risk && load.risk !== "none" ? (
          <span className="tms-live-vehicle__risk">{riskMeta[load.risk].label}</span>
        ) : null}
      </span>
      <StatusTag label={truckStatusLabel(truck.status)} tone={statusTone} />
    </button>
  );
});
