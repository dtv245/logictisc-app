import type { CustomResponseMeta } from "@/types/apiClient.types";

export const RAW_RESPONSE_META = { responseMode: "raw" } as const satisfies CustomResponseMeta;
