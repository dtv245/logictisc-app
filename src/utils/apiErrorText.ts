/** Câu báo lỗi cho người dùng từ lỗi API: ưu tiên bản dịch theo mã, rồi message của backend. */
import type { TFunction } from "i18next";

import type { ErrorParams } from "@/types/api.types";
import { resolveApiErrorMessage } from "@/utils/errorMessages";

export function apiErrorText(error: unknown, t: TFunction, fallback: string): string {
  const value = (error ?? {}) as { code?: unknown; params?: ErrorParams; message?: unknown };
  const message = typeof value.message === "string" && value.message ? value.message : fallback;
  return typeof value.code === "string" && value.code ? resolveApiErrorMessage(value.code, value.params ?? {}, message, t) : message;
}
