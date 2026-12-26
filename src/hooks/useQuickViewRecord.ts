/** Tải bản ghi cho ngăn xem nhanh: chỉ gọi API khi người dùng được xem. */
import { useCan, useOne, type BaseRecord } from "@refinedev/core";
import { useState } from "react";

import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";

export const useQuickViewRecord = <TData extends BaseRecord = BaseRecord>(
  resource: string,
  id: string | undefined,
) => {
  // Giữ id cuối để nội dung không biến mất khi ngăn đang trượt đóng.
  const [shownId, setShownId] = useState(id);
  if (id && id !== shownId) setShownId(id);

  const { data: showPermission } = useCan({
    action: "show",
    resource,
    queryOptions: { enabled: Boolean(id) },
  });
  const query = useOne<TData, ApiError>({
    id: shownId ?? "",
    queryOptions: { enabled: Boolean(id) && showPermission?.can === true },
    resource,
  });

  const isForbidden =
    showPermission?.can === false
    || (query.error instanceof ApiHttpError && query.error.statusCode === 403);

  return { isForbidden, query, record: isForbidden ? undefined : query.data?.data, shownId };
};
