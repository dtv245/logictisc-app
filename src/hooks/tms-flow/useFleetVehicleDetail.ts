/** Phần chỉ cần khi mở một xe: đơn của chuyến, hàng đang trên xe và số điện thoại tài xế. */
import { useCan, useMany, useOne } from "@refinedev/core";
import { useMemo } from "react";

import { useTripDriverAssignments } from "@/hooks/trips/useTripDriverAssignments";
import { useTripMainDriver } from "@/hooks/trips/useTripMainDriver";
import type { ApiError } from "@/types/api.types";
import type { DriverDirectoryItem } from "@/types/drivers/driver-profile.types";
import type { Load } from "@/types/loads/load.types";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import { lbsToKg } from "@/utils/loads/loadUnits";
import { loadIdsOnBoard } from "@/utils/tms-flow/fleet";

const NO_LOADS: Load[] = [];

export const useFleetVehicleDetail = ({ stops, trip, truck }: FleetVehicle) => {
  const canShowLoads = useCan({ action: "show", resource: "loads" }).data?.can === true;
  const loadIds = useMemo(() => [...new Set(stops.flatMap(({ loadId }) => (loadId ? [loadId] : [])))], [stops]);
  const loadsQuery = useMany<Load, ApiError>({
    errorNotification: false,
    ids: loadIds,
    queryOptions: { enabled: canShowLoads && loadIds.length > 0, retry: false },
    resource: "loads",
  });

  const assignments = useTripDriverAssignments(trip ? String(trip.id) : "");
  const tripDriver = useTripMainDriver(assignments.drivers);
  // Chuyến chưa phân tài xế, hoặc xe chưa có chuyến, thì gọi tài xế chính của xe.
  const needsTruckDriver = !tripDriver.main && !(trip && assignments.isLoading) && Boolean(truck.mainDriverId);
  const truckDriver = useOne<DriverDirectoryItem, ApiError>({
    errorNotification: false,
    id: truck.mainDriverId ?? "",
    queryOptions: { enabled: tripDriver.canOpen && needsTruckDriver, retry: false },
    resource: "drivers",
  });

  const loads = loadsQuery.data?.data ?? NO_LOADS;
  const onBoardIds = loadIdsOnBoard(stops);
  const onBoard = loads.filter((load) => onBoardIds.has(String(load.id)));
  const isWeightKnown = onBoard.length === onBoardIds.size && onBoard.every((load) => load.weightLbs);
  return {
    driverName: tripDriver.main?.driverName ?? truck.mainDriverName?.trim(),
    loads,
    /** Để trống khi có đơn chưa biết khối lượng, tránh ghi thiếu hàng. */
    onBoardKg: isWeightKnown ? onBoard.reduce((sum, load) => sum + lbsToKg(Number(load.weightLbs)), 0) : null,
    phone: tripDriver.phone ?? truckDriver.data?.data.phoneNumber ?? undefined,
  };
};
