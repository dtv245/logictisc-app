/** Biểu tượng trong ô vuông màu của một ô số hoặc một dòng việc. Chỉ để trang trí, chữ bên cạnh mới mang nghĩa. */
import { theme } from "antd";
import type { ReactNode } from "react";

import type { StatusTone } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";

export const ToneIcon = ({ children, tone }: { children: ReactNode; tone: StatusTone }) => {
  const { background, text } = statusColors(tone, theme.useToken().token);
  return <span aria-hidden="true" className="overview-icon" style={{ background, color: text }}>{children}</span>;
};
