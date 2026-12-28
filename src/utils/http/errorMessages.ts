/** Chọn câu báo lỗi theo ngôn ngữ giao diện, dựa trên mã lỗi và params của backend. */
import i18n, { type TFunction } from "i18next";

import { backendErrorSentences } from "@/locales/backendErrorSentences";
import type { ErrorParams } from "@/types/api.types";
import type { BackendMessage } from "@/types/notificationProvider.types";

/** Các nhóm khóa locale đã có bản dịch theo mã lỗi, xếp theo thứ tự ưu tiên. */
const CODE_NAMESPACES = [
  "contractErrors",
  "finance.errors",
  "settlements.workflow.errors",
  "payroll.errors",
  "payslips.errors",
  "rating.errors",
  "optimization.errors",
  "fleet.errors",
];

const VIETNAMESE_LETTER = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
const BACKEND_CODE = /^(?!HTTP_|ERR_)[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/;

/** Translates stable API codes and safe params; the caller's text remains a fallback. */
export function resolveApiErrorMessage(
  code: string,
  params: ErrorParams = {},
  fallback: string = code,
  t: TFunction = i18n.t.bind(i18n),
  kind: "codes" | "fields" = "codes",
): string {
  for (const namespace of [`apiErrors.${kind}`, ...CODE_NAMESPACES]) {
    const key = `${namespace}.${code}`;
    const translated = t(key, { ...params, defaultValue: "" });
    if (typeof translated === "string" && translated && translated !== key && !/\{\{[^}]+\}\}/.test(translated)) return translated;
  }
  return fallback;
}

export type TransportKind = "network" | "timeout";

export const getTransportKind = (error: Pick<BackendMessage, "code" | "statusCode">): TransportKind | undefined => {
  // statusCode 0 also covers local exceptions; only explicit transport codes
  // identify an actual connection failure.
  if (error.statusCode !== 0) return undefined;
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "timeout";
  if (error.code === "ERR_NETWORK" || error.code === "NETWORK_ERROR") return "network";
  return undefined;
};

/** Tên khóa `notifications.apiFallback.*` ứng với mã HTTP. */
export const getStatusFallback = (statusCode: number): string => {
  switch (statusCode) {
    case 400:
    case 422: return "validation";
    case 401: return "unauthorized";
    case 403: return "forbidden";
    case 404: return "notFound";
    case 409: return "conflict";
    case 504: return "timeout";
    default: return statusCode >= 500 && statusCode < 600 ? "server" : "generic";
  }
};

/** Ngôn ngữ của danh mục lỗi đang dùng; rỗng khi i18n chưa khởi tạo. */
const catalogueLanguage = (t: TFunction): "vi" | "en" | "" => {
  const language: unknown = t("apiErrors.language", { defaultValue: "" });
  return language === "vi" || language === "en" ? language : "";
};

/**
 * Trả về câu lỗi đúng ngôn ngữ giao diện.
 *
 * Backend chỉ viết tiếng Anh hoặc tiếng Việt, nên chữ có dấu tiếng Việt là đủ để phân
 * biệt. Câu cùng ngôn ngữ với giao diện được giữ nguyên vì nêu chi tiết cụ thể; câu khác
 * ngôn ngữ được thay bằng bản dịch theo mã, cuối cùng mới là câu chung kèm mã lỗi để
 * vẫn tra cứu được.
 */
export function localizeBackendMessage(error: BackendMessage, t: TFunction = i18n.t.bind(i18n)): string {
  // Lỗi không phải từ transport của ứng dụng có thể thiếu hẳn `message`.
  const { message = "", statusCode, code = "", params } = error;
  const language = catalogueLanguage(t);
  if (!language) return message;

  const transport = getTransportKind(error);
  if (transport) return t(`notifications.apiFallback.${transport}`);

  const isSentence = Boolean(message.trim()) && message !== code && !error.technical;
  if (isSentence && VIETNAMESE_LETTER.test(message) === (language === "vi")) return message;

  const translated = resolveApiErrorMessage(code, params, "", t)
    || (Object.hasOwn(backendErrorSentences[language], code) ? backendErrorSentences[language][code] : "");
  if (translated) return translated;

  const fallback = t(`notifications.apiFallback.${getStatusFallback(statusCode)}`);
  return BACKEND_CODE.test(code) ? `${fallback} (${code})` : fallback;
}
