/** Dữ liệu và thao tác của màn Kết nối Lark. Mỗi thao tác xong thì đọc lại từ nguồn. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useContext } from "react";

import { LarkSettingsSourceContext, type LarkSettingsSource } from "@/hooks/lark/larkSettingsSource";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";

type LarkAction = (source: LarkSettingsSource) => Promise<void>;
/** Chạy một thao tác rồi báo kết quả; trả về `false` khi hỏng, lỗi đã được báo sẵn. */
export type LarkRun = (action: LarkAction, done?: string) => Promise<boolean>;

export const useLarkSettings = () => {
  const source = useContext(LarkSettingsSourceContext);
  const { tenant } = useCurrentTenant();
  const queryClient = useQueryClient();
  const queryKey = ["lark", tenant?.tenantKey, "settings"];

  const settings = useQuery({
    enabled: source !== null,
    queryFn: async () => source?.load() ?? null,
    queryKey,
    retry: false,
  });
  const action = useMutation({
    mutationFn: async (run: LarkAction) => {
      if (source) await run(source);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
  const check = useMutation({ mutationFn: async () => (await source?.check()) ?? [] });

  return { action, check, isConnected: source !== null, settings };
};

/** Tìm người trong danh bạ Lark để liên kết tay. */
export const useLarkPeople = (query: string, enabled: boolean) => {
  const source = useContext(LarkSettingsSourceContext);
  const { tenant } = useCurrentTenant();
  return useQuery({
    enabled: enabled && source !== null,
    keepPreviousData: true,
    queryFn: async () => source?.findPeople(query) ?? [],
    queryKey: ["lark", tenant?.tenantKey, "people", query],
    retry: false,
  });
};
