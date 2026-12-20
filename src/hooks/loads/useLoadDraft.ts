/**
 * Bản nháp form tạo Load, lưu trên trình duyệt này theo tenant + người dùng.
 *
 * Backend chỉ nhận Load đủ trường bắt buộc (CreateLoadRequest), nên "Lưu nháp" khi chưa đủ dữ liệu
 * được giữ cục bộ — không gửi lên máy chủ, không xuất hiện trong danh sách Load. Giá cước và báo giá
 * KHÔNG được lưu vào nháp: khôi phục nháp luôn tính lại giá.
 */
import dayjs from "dayjs";
import { useCallback, useMemo, useState } from "react";

import { useCurrentUser } from "@/hooks/useCurrentUser";

const PREFIX = "logisticsx.loadDraft";
const DATE_FIELDS = ["requestedPickupDate", "requestedDeliveryDate"] as const;
const NEVER_DRAFTED = ["deliveryCostAmount", "pricingQuote", "priceOverrideReason", "expectedVersion"];

export interface LoadDraft {
  savedAt: string;
  values: Record<string, unknown>;
}

const storage = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export function serializeLoadDraft(values: Record<string, unknown>, now = new Date()): LoadDraft {
  const copy: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (NEVER_DRAFTED.includes(key) || value === undefined) continue;
    copy[key] = dayjs.isDayjs(value) ? value.toISOString() : value;
  }
  return { savedAt: now.toISOString(), values: copy };
}

export function restoreLoadDraftValues(draft: LoadDraft): Record<string, unknown> {
  const values = { ...draft.values };
  for (const field of DATE_FIELDS) {
    const raw = values[field];
    if (typeof raw === "string" && dayjs(raw).isValid()) values[field] = dayjs(raw);
  }
  return values;
}

export function useLoadDraft() {
  const user = useCurrentUser();
  const key = useMemo(() => {
    const tenantKey = user.data?.tenantKey;
    const userId = user.data?.id;
    return tenantKey && userId ? `${PREFIX}.${tenantKey}.${userId}` : null;
  }, [user.data?.id, user.data?.tenantKey]);

  const read = useCallback((): LoadDraft | null => {
    if (!key) return null;
    try {
      const raw = storage()?.getItem(key);
      const parsed = raw ? (JSON.parse(raw) as LoadDraft) : null;
      return parsed && typeof parsed.savedAt === "string" && parsed.values ? parsed : null;
    } catch {
      return null;
    }
  }, [key]);

  const [, setVersion] = useState(0);
  const draft = read();

  return {
    available: key !== null,
    draft,
    save: (values: Record<string, unknown>) => {
      if (!key) return false;
      storage()?.setItem(key, JSON.stringify(serializeLoadDraft(values)));
      setVersion((current) => current + 1);
      return true;
    },
    clear: () => {
      if (key) storage()?.removeItem(key);
      setVersion((current) => current + 1);
    },
  };
}
