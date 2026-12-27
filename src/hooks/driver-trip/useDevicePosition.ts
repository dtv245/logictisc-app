import { useQuery } from "@tanstack/react-query";

import { readDevicePosition } from "@/lib/devicePosition";

const FRESH_MS = 60_000;

/** Vị trí điện thoại lúc mở màn, để gửi kèm báo cáo. `readAt` là lúc bắt được. */
export const useDevicePosition = () => {
  const { data, dataUpdatedAt, isLoading } = useQuery({
    networkMode: "always",
    queryFn: readDevicePosition,
    queryKey: ["device-position"],
    refetchInterval: FRESH_MS,
    retry: false,
  });
  return { isLoading, position: data ?? null, readAt: dataUpdatedAt };
};
