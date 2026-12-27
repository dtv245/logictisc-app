/** Tệp đã lưu của một tài xế, để gắn vào giấy tờ. */
import { useCan, useList } from "@refinedev/core";

import type { ApiError } from "@/types/api.types";
import type { Document } from "@/types/documents/document.types";

const NO_DOCUMENTS: Document[] = [];

export const useDriverDocuments = (driverId: string, enabled: boolean) => {
  const canList = useCan({ action: "list", resource: "documents" }).data?.can === true;
  const query = useList<Document, ApiError>({
    errorNotification: false,
    filters: [{ field: "employeeId", operator: "eq", value: driverId }],
    pagination: { current: 1, pageSize: 100 },
    queryOptions: { enabled: enabled && canList, retry: false },
    resource: "documents",
  });
  return query.data?.data ?? NO_DOCUMENTS;
};
