/** Hàng của chuyến xếp theo chiều thùng xe: đơn giao sau nằm phía đầu xe, đơn giao trước nằm gần cửa. */
import type { TripStopExecution } from "@/types/trips/trips.types";
import { lbsToKg } from "@/utils/loads/loadUnits";
import { stopKind } from "@/utils/trips/tripProgress";

interface CargoLoad {
  id: string | number;
  number?: number | string | null;
  volumeCuft?: number | null;
  weightLbs?: number | null;
}

export interface CargoSegment {
  loadId: string;
  number: string;
  weightKg: number;
}

export interface TripCargo {
  /** Từ đầu xe ra cửa xe; chỉ gồm đơn đã có khối lượng. */
  segments: CargoSegment[];
  totalKg: number;
}

export const arrangeTripCargo = (
  loads: readonly CargoLoad[],
  orderedStops: readonly TripStopExecution[],
): TripCargo => {
  const deliveryIndex = (loadId: string) =>
    orderedStops.findLastIndex((stop) => stop.loadId === loadId && stopKind(stop) === "delivery");

  const segments = loads
    .map((load) => ({
      loadId: String(load.id),
      number: String(load.number ?? "—"),
      weightKg: load.weightLbs ? lbsToKg(Number(load.weightLbs)) : 0,
    }))
    .filter((segment) => segment.weightKg > 0)
    .sort((left, right) => deliveryIndex(right.loadId) - deliveryIndex(left.loadId));

  return { segments, totalKg: segments.reduce((sum, segment) => sum + segment.weightKg, 0) };
};
