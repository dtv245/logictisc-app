/** Tình trạng và giấy tờ của một tài xế: bằng lái, giấy khám sức khỏe, có nhận chuyến được không. */
import { useDriverRecords, useDriverStatus } from "@/hooks/drivers/useDriverRecords";
import { currentPaper, driverBlock, requiredPapers } from "@/utils/drivers/driverPapers";

export const useDriverReadiness = (driverId?: string) => {
  const status = useDriverStatus(driverId);
  const licenses = useDriverRecords(driverId, "licenses");
  const healthChecks = useDriverRecords(driverId, "health-checks");
  const queries = [status, licenses, healthChecks];

  const data =
    status.data !== undefined && licenses.data && healthChecks.data
      ? {
          health: currentPaper(healthChecks.data.items),
          license: currentPaper(licenses.data.items),
          status: status.data,
        }
      : undefined;

  return {
    block: data ? driverBlock(data, data.status?.availability) : null,
    data,
    isError: !data && queries.some(({ isError }) => isError),
    isLoading: !data && queries.every(({ isError }) => !isError),
    /** Hai loại giấy bắt buộc để nhận chuyến, kể cả loại chưa có trong hồ sơ. */
    papers: data ? requiredPapers(data, new Date()) : [],
    refetch: () => queries.forEach((query) => void query.refetch()),
  };
};

export type DriverReadiness = ReturnType<typeof useDriverReadiness>;
