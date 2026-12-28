/** Câu báo lỗi cho người dùng từ lỗi API: ưu tiên bản dịch theo mã, rồi câu của backend nếu đúng ngôn ngữ. */
import type { TFunction } from "i18next";

import type { ErrorParams } from "@/types/api.types";
import { localizeBackendMessage, resolveApiErrorMessage } from "@/utils/http/errorMessages";

export function apiErrorText(error: unknown, t: TFunction, fallback: string): string {
  const value = (error ?? {}) as { code?: unknown; params?: ErrorParams; message?: unknown; statusCode?: unknown; status?: unknown };
  const message = typeof value.message === "string" ? value.message : "";
  const code = typeof value.code === "string" ? value.code : "";
  if (!code) return message || fallback;

  const translated = resolveApiErrorMessage(code, value.params ?? {}, "", t);
  if (translated || !message) return translated || fallback;
  const statusCode = Number(value.statusCode ?? value.status);
  return localizeBackendMessage({ message, code, statusCode, params: value.params }, t);
}
