import { theme } from "antd";
import type { ReactNode } from "react";

import type { StatusTone } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";

interface SeverityIconProps {
  icon: ReactNode;
  size: number;
  tone: StatusTone;
}

/** Ô vuông có viền và biểu tượng, màu theo mức của thông báo; chỉ để nhìn, chữ bên cạnh đã nói đủ. */
export const SeverityIcon = ({ icon, size, tone }: SeverityIconProps) => {
  const { token } = theme.useToken();
  const colors = statusColors(tone, token);

  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        flex: "none",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        color: colors.text,
        fontSize: size / 2,
        background: colors.background,
        border: `1px solid ${colors.border}`,
        borderRadius: token.borderRadiusLG,
      }}
    >
      {icon}
    </span>
  );
};
