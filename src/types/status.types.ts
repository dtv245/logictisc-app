import type { ReactNode } from "react";

export type StatusTone =
  | "success"
  | "processing"
  | "warning"
  | "error"
  | "neutral";

export interface StatusStyleConfig {
  /** Màu chữ (text) — đảm bảo contrast ratio ≥ 4.5:1 */
  color: string;
  /** Màu nền (background) */
  bg: string;
  /** Màu viền (border) */
  border: string;
  /** Màu chấm tròn (indicator dot) */
  dotColor: string;
  /** Icon tùy chọn nếu muốn bổ sung */
  icon?: ReactNode;
}
