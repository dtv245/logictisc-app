/** Đọc và ghi từng nhóm giấy tờ trong hồ sơ tài xế. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import type { DriverSectionKey } from "@/constants/driverRecords";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { ApiHttpError } from "@/lib/httpError";
import type { DriverProfileRecordKey } from "@/types/drivers/driver-profile.types";

const PAGE = { page: 1, pageSize: 100 };

/** Phần chưa ai nhập thì backend trả 404, đó không phải lỗi. */
const missingAsNull = (error: unknown): null => {
  if (error instanceof ApiHttpError && error.statusCode === 404) return null;
  throw error;
};

const useProfileQuery = <TData>(
  driverId: string | undefined,
  key: string,
  load: (driverId: string, signal?: AbortSignal) => Promise<TData>,
  enabled: boolean,
) => {
  const { tenant } = useCurrentTenant();
  return useQuery({
    enabled: enabled && Boolean(driverId),
    queryFn: ({ signal }) => load(driverId ?? "", signal),
    queryKey: ["drivers", "records", tenant?.tenantKey ?? "tenant", driverId, key],
    retry: false,
  });
};

export const useDriverRecords = <TKey extends DriverProfileRecordKey>(
  driverId: string | undefined,
  section: TKey,
  enabled = true,
) => useProfileQuery(driverId, section, (id, signal) => driverProfileApi.listRecords(id, section, PAGE, signal), enabled);

export const useDriverPersonalProfile = (driverId: string | undefined) =>
  useProfileQuery(driverId, "profile", (id, signal) => driverProfileApi.getProfile(id, signal).catch(missingAsNull), true);

export const useDriverStatus = (driverId: string | undefined) =>
  useProfileQuery(
    driverId,
    "operational-status",
    (id, signal) => driverProfileApi.getOperationalStatus(id, signal).catch(missingAsNull),
    true,
  );

export interface DriverRecordChange {
  /** Bỏ trống là ngưng dùng bản ghi. */
  body?: Record<string, unknown>;
  recordId?: string;
  section: DriverSectionKey;
}

const save = (driverId: string, { body, recordId, section }: DriverRecordChange): Promise<unknown> => {
  if (section === "profile") return driverProfileApi.saveProfile(driverId, body as never);
  if (section === "operational-status") return driverProfileApi.saveOperationalStatus(driverId, body as never);
  if (!body) return driverProfileApi.deactivateRecord(driverId, section, recordId ?? "");
  return recordId
    ? driverProfileApi.updateRecord(driverId, section, recordId, body as never)
    : driverProfileApi.createRecord(driverId, section, body as never);
};

export const useDriverRecordMutation = (driverId: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: DriverRecordChange) => save(driverId, change),
    onSuccess: () => client.invalidateQueries({ queryKey: ["drivers"] }),
  });
};
