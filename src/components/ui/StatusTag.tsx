import type { CSSProperties } from "react";
import { Tag, theme } from "antd";

import type { StatusTone, StatusToneMap } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";

export interface StatusTagProps {
  label: string;
  /** Tông theo nghĩa; tra bằng `statusTone(giá trị, đối tượng)`. */
  tone?: StatusTone;
  /** Giá trị thô, dùng cùng `statusMap`. */
  statusKey?: string;
  /** Bảng riêng của một màn; giá trị không có trong bảng thì dùng `tone`. */
  statusMap?: StatusToneMap;
  className?: string;
  style?: CSSProperties;
}

/** Nhãn trạng thái: chấm màu, chữ đậm màu và nền nhạt cùng tông. Luôn có chữ, màu không đứng một mình. */
export function StatusTag({
  label,
  tone = "neutral",
  statusKey,
  statusMap,
  className,
  style,
}: StatusTagProps) {
  const { token } = theme.useToken();
  const mapped = statusKey ? (statusMap?.[statusKey] ?? statusMap?.[statusKey.toLowerCase()]) : undefined;
  const { tone: resolvedTone, icon } =
    typeof mapped === "object" ? mapped : { tone: mapped ?? tone, icon: undefined };
  const colors = statusColors(resolvedTone, token);

  return (
    <Tag
      aria-label={label}
      role="status"
      className={`status-tag status-tag--${resolvedTone} ${className ?? ""}`.trim()}
      style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.text, ...style }}
    >
      {icon ? (
        <span aria-hidden="true" className="status-tag__icon">{icon}</span>
      ) : (
        <span aria-hidden="true" className="status-tag__dot" style={{ backgroundColor: colors.dot }} />
      )}
      <span>{label}</span>
    </Tag>
  );
}
