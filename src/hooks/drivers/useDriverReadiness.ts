/** Tình trạng và giấy tờ của một tài xế: bằng lái, giấy khám sức khỏe, có nhận chuyến được không. */
import { useQuery } from "@tanstack/react-query";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { ApiHttpError } from "@/lib/httpError";
import { currentPaper, driverBlock, requiredPapers } from "@/utils/drivers/driverPapers";

const PAGE = { page: 1, pageSize: 20 };

/** Tài xế mới chưa ai ghi tình trạng thì backend trả 404, đó không phải lỗi. */
const missingAsNull = (error: unknown): null => {
  if (error instanceof ApiHttpError && error.statusCode === 404) return null;
  throw error;
};

export const useDriverReadiness = (driverId?: string) => {
  const { tenant } = useCurrentTenant();
  const query = useQuery({
    enabled: Boolean(driverId),
    queryFn: async ({ signal }) => {
      const id = driverId ?? "";
      const [status, licenses, healthChecks] = await Promise.all([
        driverProfileApi.getOperationalStatus(id, signal).catch(missingAsNull),
        driverProfileApi.listRecords(id, "licenses", PAGE, signal),
        driverProfileApi.listRecords(id, "health-checks", PAGE, signal),
      ]);
      return { health: currentPaper(healthChecks.items), license: currentPaper(licenses.items), status };
    },
    queryKey: ["drivers", "readiness", tenant?.tenantKey ?? "tenant", driverId],
    retry: false,
  });

  return {
    block: query.data ? driverBlock(query.data, query.data.status?.availability) : null,
    data: query.data,
    isError: query.isError,
    isLoading: query.isLoading,
    /** Hai loại giấy bắt buộc để nhận chuyến, kể cả loại chưa có trong hồ sơ. */
    papers: query.data ? requiredPapers(query.data, new Date()) : [],
    refetch: () => void query.refetch(),
  };
};

export type DriverReadiness = ReturnType<typeof useDriverReadiness>;
