/** Màu của tám tông trạng thái, theo nền sáng và nền tối. */
import type { GlobalToken } from "antd";

import type { StatusTone } from "@/types/status.types";

export interface StatusColors {
  text: string;
  background: string;
  border: string;
  /** Chấm 6px đứng trước chữ. */
  dot: string;
}

/** `darkAlgorithm` của antd đặt màu gốc của nền là đen. */
export const isDarkTheme = (token: GlobalToken): boolean => token.colorBgBase === "#000";

type Family = "ai" | "idle" | "late" | "ok" | "run" | "warn";

const FAMILY: Record<StatusTone, Family> = {
  error: "late",
  moving: "run",
  neutral: "idle",
  processing: "run",
  success: "ok",
  suggestion: "ai",
  urgent: "late",
  warning: "warn",
};

const LIGHT: Record<Family, Omit<StatusColors, "border">> = {
  ai: { background: "#ecfccb", dot: "#4d7c0f", text: "#4d7c0f" },
  idle: { background: "rgba(100,116,139,0.1)", dot: "#94a3b8", text: "#475569" },
  late: { background: "rgba(244,63,94,0.1)", dot: "#f43f5e", text: "#be123c" },
  ok: { background: "rgba(16,185,129,0.1)", dot: "#10b981", text: "#047857" },
  run: { background: "rgba(59,130,246,0.1)", dot: "#3b82f6", text: "#1d4ed8" },
  warn: { background: "rgba(245,158,11,0.1)", dot: "#f59e0b", text: "#92400e" },
};

const DARK: Record<Family, Omit<StatusColors, "border">> = {
  ai: { background: "rgba(163,230,53,0.14)", dot: "#a3e635", text: "#a3e635" },
  idle: { background: "rgba(148,163,184,0.16)", dot: "#64748b", text: "#cbd5e1" },
  late: { background: "rgba(244,63,94,0.16)", dot: "#f43f5e", text: "#fb7185" },
  ok: { background: "rgba(16,185,129,0.16)", dot: "#10b981", text: "#34d399" },
  run: { background: "rgba(59,130,246,0.16)", dot: "#3b82f6", text: "#60a5fa" },
  warn: { background: "rgba(245,158,11,0.16)", dot: "#f59e0b", text: "#fbbf24" },
};

export const statusColors = (tone: StatusTone, token: GlobalToken): StatusColors => {
  const colors = (isDarkTheme(token) ? DARK : LIGHT)[FAMILY[tone]];
  return { ...colors, border: "transparent" };
};

/** Hai màu của biểu đồ có hai dãy số, theo thứ tự cố định. Không dùng màu dành cho trạng thái. */
export const chartColors = (token: GlobalToken): readonly [string, string] =>
  isDarkTheme(token) ? ["#a78bfa", "#60a5fa"] : ["#6a3afe", "#3b82f6"];
