/**
 * Connects Refine notifications to Ant Design. Every sentence shown here follows the
 * current UI language; the shared resolver picks the text.
 */
import { createElement, isValidElement, useMemo, type ReactNode } from "react";
import type { NotificationProvider, OpenNotificationParams } from "@refinedev/core";
import { App, Button } from "antd";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { resolveNotificationError, translateErrorCode } from "@/lib/apiErrorNotification";
import { findBackendMessage } from "@/lib/backendMessageLookup";
import { localizeBackendMessage } from "@/utils/http/errorMessages";
import type { NotificationContent, OperationType } from "@/types/notificationProvider.types";
export type { OperationType } from "@/types/notificationProvider.types";

/** Resource có tên trong `notifications.resourceNames`; thứ tự quyết định kết quả khi khớp nhiều tên. */
export const NOTIFICATION_RESOURCES = [
  "customers", "employees", "terminals", "trucks", "loads", "trips", "invoices", "payments",
  "documents", "notifications", "load-board", "containers", "drivers", "hos-eld", "dvir",
  "maintenance", "accidents", "expenses", "products", "roles", "settlements", "payroll", "payslips",
] as const;

/** Tìm tên resource theo ngôn ngữ giao diện từ key hoặc message */
export const detectResourceName = (t: TFunction, key?: string, text?: string): string | undefined => {
  const combined = `${key ?? ""} ${text ?? ""}`.toLowerCase();
  const resource = NOTIFICATION_RESOURCES.find((name) => {
    const singular = name.replace(/s$/, "");
    return combined.includes(name) || (singular.length > 3 && combined.includes(singular));
  });
  return resource && t(`notifications.resourceNames.${resource}`);
};

export const detectOperation = (key?: string, message?: string): OperationType => {
  const combined = `${key ?? ""} ${message ?? ""}`.toLowerCase();
  if (
    combined.includes("login") ||
    combined.includes("auth") ||
    combined.includes("lark") ||
    combined.includes("đăng nhập") ||
    combined.includes("xác thực")
  ) {
    return "auth";
  }
  if (
    combined.includes("creat") ||
    combined.includes("tạo") ||
    combined.includes("thêm")
  ) {
    return "create";
  }
  if (
    combined.includes("edit") ||
    combined.includes("updat") ||
    combined.includes("sửa") ||
    combined.includes("cập nhật")
  ) {
    return "update";
  }
  if (
    combined.includes("delet") ||
    combined.includes("remove") ||
    combined.includes("xóa") ||
    combined.includes("hủy")
  ) {
    return "delete";
  }
  if (
    combined.includes("list") ||
    combined.includes("getone") ||
    combined.includes("getmany") ||
    combined.includes("tải") ||
    combined.includes("truy vấn")
  ) {
    return "read";
  }
  return "unknown";
};

/** Trích xuất mã trạng thái HTTP (status code) nếu có tiền tố tường minh */
export const extractStatusCode = (message?: string, description?: string): number | undefined => {
  const combined = `${message ?? ""} ${description ?? ""}`;
  const match = combined.match(/(?:status code:?|mã:?|http_?|mã trạng thái:?)\s*(\d{3})/i);
  if (match) {
    return parseInt(match[1], 10);
  }
  if (/status code: 0\b|\(mã: 0\)|HTTP_0\b/.test(combined)) {
    return 0;
  }
  return undefined;
};

/** Dịch câu do backend trả về; chữ của chính ứng dụng được giữ nguyên. */
const localizeText = (text: string, t: TFunction): string => {
  const known = findBackendMessage(text);
  return known ? localizeBackendMessage(known, t) : text;
};

/** Format nội dung description một cách an toàn và chi tiết */
export const formatDescriptionContent = (rawDescription: unknown, t: TFunction): ReactNode => {
  if (!rawDescription) return undefined;
  if (isValidElement(rawDescription)) return rawDescription;

  if (typeof rawDescription === "object") {
    const obj = rawDescription as Record<string, unknown>;
    const errorsMap = (obj.errors && typeof obj.errors === "object" ? obj.errors : obj) as Record<string, unknown>;
    const lines: string[] = [];
    for (const [field, val] of Object.entries(errorsMap)) {
      if (Array.isArray(val)) {
        lines.push(`${field}: ${val.join(", ")}`);
      } else if (typeof val === "string" && field !== "message" && field !== "code" && field !== "name") {
        lines.push(`${field}: ${val}`);
      }
    }
    if (lines.length > 0) {
      return createElement(
        "div",
        { style: { marginTop: 4 } },
        lines.map((line, idx) =>
          createElement("div", { key: idx, style: { fontSize: 13, lineHeight: "1.4" } }, `• ${line}`)
        )
      );
    }
    if (typeof obj.message === "string") {
      return formatDescriptionContent(obj.message, t);
    }
    return JSON.stringify(rawDescription);
  }

  if (typeof rawDescription === "string") {
    const trimmed = rawDescription.trim();

    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try {
        const parsed = JSON.parse(trimmed);
        return formatDescriptionContent(parsed, t);
      } catch {
        // Tiếp tục xử lý như chuỗi thông thường
      }
    }

    return translateErrorCode(trimmed, t) ?? localizeText(trimmed, t);
  }

  return String(rawDescription);
};

export const resolveNotificationContent = (params: OpenNotificationParams, t: TFunction): NotificationContent => {
  const { type, message: rawMessage, description: rawDescription, key } = params;
  const messageStr = typeof rawMessage === "string" ? rawMessage : "";
  const descStr = typeof rawDescription === "string" ? rawDescription.trim() : "";
  const operation = detectOperation(key, messageStr);
  const resourceName = detectResourceName(t, key, messageStr);
  const statusCode = extractStatusCode(messageStr, descStr);

  // Xử lý thông báo thành công (Success)
  if (type === "success") {
    let title: ReactNode = rawMessage;
    if (messageStr.startsWith("Successfully") || messageStr === "success" || messageStr === "Successful") {
      if (operation === "create") {
        title = resourceName ? t("notifications.presentation.successCreateResource", { resource: resourceName }) : t("notifications.presentation.successCreate");
      } else if (operation === "update") {
        title = resourceName ? t("notifications.presentation.successUpdateResource", { resource: resourceName }) : t("notifications.presentation.successUpdate");
      } else if (operation === "delete") {
        title = resourceName ? t("notifications.presentation.successDeleteResource", { resource: resourceName }) : t("notifications.presentation.successDelete");
      } else if (operation === "auth") {
        title = t("notifications.presentation.successAuth");
      } else {
        title = t("notifications.presentation.successGeneric");
      }
    }
    return {
      message: title,
      description: formatDescriptionContent(rawDescription, t),
      duration: 3.5,
    };
  }

  // Xử lý thông báo tiến trình (Progress / Undoable)
  if (type === "progress") {
    return {
      message: rawMessage || t("notifications.presentation.progress"),
      description: formatDescriptionContent(rawDescription, t),
      duration: (params.undoableTimeout ?? 5000) / 1000,
    };
  }

  if (type === "error") {
    return resolveNotificationError({
      kind: "compatibility",
      t,
      statusCode,
      rawMessage: messageStr,
      rawDescription: descStr,
      operation,
      resourceLabel: resourceName,
      message: localizeText(rawMessage, t),
      description: formatDescriptionContent(rawDescription, t),
    });
  }

  return {
    message: rawMessage,
    description: formatDescriptionContent(rawDescription, t),
    duration: 4.5,
  };
};

const getNotificationKey = (params: OpenNotificationParams): string =>
  params.key ?? `${params.type}-${typeof params.message === "string" ? params.message : "notification"}`;

export const useAntdNotificationProvider = (): NotificationProvider => {
  const { notification } = App.useApp();
  const { t } = useTranslation();

  return useMemo(
    () => ({
      open: (params: OpenNotificationParams) => {
        const resolved = resolveNotificationContent(params, t);
        const config = {
          key: getNotificationKey(params),
          message: resolved.message,
          description: resolved.description,
          duration: resolved.duration,
          btn: params.cancelMutation
            ? createElement(
                Button,
                { size: "small", onClick: params.cancelMutation },
                t("common.undo"),
              )
            : undefined,
        };

        if (params.type === "success") {
          notification.success(config);
        } else if (params.type === "error") {
          notification.error(config);
        } else {
          notification.open(config);
        }
      },
      close: (key: string) => notification.destroy(key),
    }),
    [notification, t],
  );
};
