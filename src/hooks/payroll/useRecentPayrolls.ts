/**
 * Các bảng lương đã mở trên trình duyệt này. Backend chưa có danh sách bảng lương, nên app nhớ mã của
 * vài bảng gần nhất theo công ty và người dùng; không lưu tên hay số tiền.
 */
import { useCallback, useMemo, useState } from "react";

import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { forgetRecentSelection, readRecentSelections, rememberRecentSelection, type SelectionStorage } from "@/utils/crud/recentSelections";
import { isUuid } from "@/utils/validation/uuid";

const PREFIX = "logisticsx.recentPayrolls";

const NO_STORAGE: SelectionStorage = { getItem: () => null, setItem: () => undefined };

const storage = (): SelectionStorage => {
  try {
    return window.localStorage;
  } catch {
    return NO_STORAGE;
  }
};

export const useRecentPayrolls = () => {
  const { data: user } = useCurrentUser();
  const key = user?.tenantKey && user.id ? `${PREFIX}.${user.tenantKey}.${user.id}` : undefined;
  const [version, setVersion] = useState(0);

  const ids = useMemo(
    // `version` đổi sau mỗi lần ghi để đọc lại.
    () => (key && version >= 0 ? readRecentSelections(storage(), key).filter(isUuid) : []),
    [key, version],
  );
  const remember = useCallback((id: string) => {
    if (!key) return;
    rememberRecentSelection(storage(), key, id);
    setVersion((current) => current + 1);
  }, [key]);
  const forget = useCallback((id: string) => {
    if (!key) return;
    forgetRecentSelection(storage(), key, id);
    setVersion((current) => current + 1);
  }, [key]);

  return { forget, ids, remember };
};
