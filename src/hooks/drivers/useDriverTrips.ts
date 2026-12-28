/**
 * Chuyến của một tài xế. Backend chưa có danh sách chuyến theo tài xế, nên lấy chuyến của
 * xe người đó đang giữ.
 */
import { useDriverVehicles } from "@/hooks/drivers/useDriverVehicles";
import { useTruckTrips } from "@/hooks/trucks/useTruckTrips";
import { isStatus } from "@/utils/status/statusMatch";

export const useDriverTrips = (driverId: string) => {
  const { byDriver, isLoading, refetch } = useDriverVehicles();
  const assigned = byDriver.get(driverId);
  const trips = useTruckTrips(assigned?.vehicle.truck.id);
  const planned = trips.trips
    .filter(({ status }) => isStatus(status, "planned"))
    .sort((left, right) => left.number - right.number);

  return {
    ...trips,
    assigned,
    isLoading: isLoading || (assigned !== undefined && trips.canList && trips.isLoading),
    /** Chuyến chờ phát lệnh kế tiếp của xe. */
    next: planned[0],
    refetch: () => {
      refetch();
      trips.refetch();
    },
  };
};

export type DriverTrips = ReturnType<typeof useDriverTrips>;
