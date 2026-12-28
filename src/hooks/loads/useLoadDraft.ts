/**
 * Bản nháp form tạo Load, lưu trên trình duyệt này theo tenant + người dùng.
 *
 * Backend chỉ nhận Load đủ trường bắt buộc (CreateLoadRequest), nên "Lưu nháp" khi chưa đủ dữ liệu
 * được giữ cục bộ — không gửi lên máy chủ, không xuất hiện trong danh sách Load. App cũng tự lưu sau mỗi lần nhập. Giá cước và báo giá
 * KHÔNG được lưu vào nháp: khôi phục nháp luôn tính lại giá.
 */
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useCurrentUser } from "@/hooks/auth/useCurrentUser";

const PREFIX = "logisticsx.loadDraft";
const DATE_FIELDS = ["requestedPickupDate", "requestedDeliveryDate"] as const;
const AUTOSAVE_DELAY_MS = 1000;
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
  /** Bản nháp là của lần nhập này; bản có sẵn từ trước thì phải hỏi người dùng, không được ghi đè. */
  const [isCurrent, setIsCurrent] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const cancelAutosave = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const draft = read();
  const isWaitingAnswer = draft !== null && !isCurrent;

  const save = (values: Record<string, unknown>) => {
    if (!key) return false;
    cancelAutosave();
    storage()?.setItem(key, JSON.stringify(serializeLoadDraft(values)));
    setIsCurrent(true);
    setVersion((current) => current + 1);
    return true;
  };

  return {
    available: key !== null,
    /** Bản nháp của lần nhập trước, đang chờ người dùng chọn dùng tiếp hay bỏ. */
    offered: isWaitingAnswer ? draft : null,
    /** Lúc lưu gần nhất của lần nhập này. */
    savedAt: isWaitingAnswer ? null : (draft?.savedAt ?? null),
    save,
    autosave: (readValues: () => Record<string, unknown>) => {
      if (isWaitingAnswer) return;
      cancelAutosave();
      timer.current = window.setTimeout(() => save(readValues()), AUTOSAVE_DELAY_MS);
    },
    resume: () => setIsCurrent(true),
    clear: () => {
      cancelAutosave();
      if (key) storage()?.removeItem(key);
      setIsCurrent(false);
      setVersion((current) => current + 1);
    },
  };
}
