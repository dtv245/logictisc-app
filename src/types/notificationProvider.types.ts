import type { TFunction } from "i18next";
import type { ReactNode } from "react";
import type { ErrorParams } from "@/types/api.types";

/** Nhận diện loại thao tác CRUD / Auth */
export type OperationType = "create" | "update" | "delete" | "read" | "auth" | "unknown";

/** Câu lỗi nhận từ API, kèm dữ liệu đủ để dịch lại theo ngôn ngữ giao diện. */
export interface BackendMessage {
  message: string;
  statusCode: number;
  code?: string;
  params?: ErrorParams;
  /** Câu do Axios sinh ra khi không có phản hồi hợp lệ, không dành cho người dùng. */
  technical?: boolean;
}

export interface NotificationError extends BackendMessage {
  cause?: unknown;
  hasMachineParams?: boolean;
}

export interface ErrorNotificationContext {
  key?: string;
  operation?: "create" | "update" | "delete";
  resourceLabel?: string;
}

/** Text-only Refine notifications, which no longer carry the structured HTTP error. */
export interface CompatibilityNotificationError {
  kind: "compatibility";
  t: TFunction;
  statusCode: number | undefined;
  rawMessage: string;
  rawDescription: string;
  operation: OperationType;
  resourceLabel: string | undefined;
  message: ReactNode;
  description: ReactNode;
}

export interface StructuredNotificationError {
  kind: "structured";
  cause: unknown;
  t: TFunction;
  context: ErrorNotificationContext;
}

export interface NotificationContent {
  message: ReactNode;
  description?: ReactNode;
  duration?: number;
}
