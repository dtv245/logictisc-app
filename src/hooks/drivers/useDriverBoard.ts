/**
 * Phần thông tin của danh sách tài xế mà `GET /api/drivers` không trả: tình trạng, xe và chuyến, ca làm
 * hôm nay, giấy sắp hết hạn. Mỗi nguồn đọc một lượt cho cả đội, không gọi riêng cho từng dòng.
 */
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { useAttendanceToday } from "@/hooks/drivers/useAttendanceToday";
import { useDriverVehicles } from "@/hooks/drivers/useDriverVehicles";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { DriverAvailability } from "@/types/drivers/driver-profile.types";
import { driversOfToday } from "@/utils/dashboard/today";
import { DRIVER_AVAILABILITIES } from "@/utils/drivers/driverDisplay";
import { nearestExpiring } from "@/utils/drivers/driverPapers";

const REFRESH_MS = 60_000;
const SLOW_REFRESH_MS = 5 * 60_000;
const PAGE = { page: 1, pageSize: 100 };
/** Xa hơn mức này thì chưa cần nhắc ở danh sách. */
export const DRIVER_PAPER_DAYS = 90;

export const useDriverBoard = () => {
  const { tenant } = useCurrentTenant();
  const tenantKey = tenant?.tenantKey ?? "tenant";
  const { byDriver, vehicles } = useDriverVehicles();
  const attendance = useAttendanceToday(true);

  const availability = useQuery({
    queryFn: async ({ signal }) => {
      const groups = await Promise.all([
        driverProfileApi.listDrivers({ page: 1, pageSize: 1 }, signal),
        ...DRIVER_AVAILABILITIES.map((value) => driverProfileApi.listDrivers({ ...PAGE, availability: value }, signal)),
      ]);
      const [all, ...rest] = groups;
      const counts: Record<string, number> = { all: all.totalItems };
      const of = new Map<string, DriverAvailability>();
      rest.forEach(({ items, totalItems }, index) => {
        counts[DRIVER_AVAILABILITIES[index]] = totalItems;
        for (const { id } of items) of.set(id, DRIVER_AVAILABILITIES[index]);
      });
      return { counts, of };
    },
    queryKey: ["drivers", "availability-groups", tenantKey],
    refetchInterval: REFRESH_MS,
    retry: false,
  });
  const expiring = useQuery({
    queryFn: ({ signal }) => driverProfileApi.listExpiring({ ...PAGE, days: DRIVER_PAPER_DAYS }, signal),
    queryKey: ["drivers", "expiring", tenantKey, DRIVER_PAPER_DAYS],
    refetchInterval: SLOW_REFRESH_MS,
    retry: false,
  });

  const papers = useMemo(() => nearestExpiring(expiring.data?.items ?? []), [expiring.data]);
  const days = useMemo(
    () => new Map(driversOfToday(attendance.data?.items ?? [], vehicles).map((day) => [day.row.driverId, day])),
    [attendance.data, vehicles],
  );

  return {
    availabilityOf: (driverId: string) => availability.data?.of.get(driverId),
    counts: availability.data?.counts,
    dayOf: (driverId: string) => days.get(driverId),
    isPapersKnown: expiring.data !== undefined,
    paperOf: (driverId: string) => papers.get(driverId),
    vehicleOf: (driverId: string) => byDriver.get(driverId),
  };
};
