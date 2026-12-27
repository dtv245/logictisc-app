/** Giấy tờ đã lưu của một xe, giấy hết hạn sớm nhất đứng trước. */
import { useCan, useList } from "@refinedev/core";
import { useMemo } from "react";

import type { ApiError } from "@/types/api.types";
import type { Document } from "@/types/documents/document.types";

const NO_PAPERS: Document[] = [];

export const useTruckPapers = (truckId: string | undefined) => {
  const canList = useCan({ action: "list", resource: "documents" }).data?.can === true;
  const query = useList<Document, ApiError>({
    errorNotification: false,
    filters: [{ field: "truckId", operator: "eq", value: truckId }],
    pagination: { current: 1, pageSize: 100 },
    queryOptions: { enabled: canList && Boolean(truckId), retry: false },
    resource: "documents",
  });
  const documents = query.data?.data ?? NO_PAPERS;
  const papers = useMemo(
    () => [...documents].sort((left, right) => (left.expiryDate ?? "9999").localeCompare(right.expiryDate ?? "9999")),
    [documents],
  );

  return { canList, isError: query.isError, isLoading: query.isLoading, papers, refetch: () => void query.refetch() };
};
