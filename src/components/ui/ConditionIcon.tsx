/** Dấu đạt, cần chú ý hoặc không đạt đặt trước một điều kiện. */
import { theme } from "antd";
import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ConditionState } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";

const ICONS = { fail: CircleX, ok: CircleCheck, warn: CircleAlert } as const;
const TONES = { fail: "error", ok: "success", warn: "warning" } as const;

export const ConditionIcon = ({ state }: { state: ConditionState }) => {
  const { t } = useTranslation();
  const { token } = theme.useToken();
  const Icon = ICONS[state];
  return (
    <Icon
      aria-label={t(`common.condition.${state}`)}
      style={{ color: statusColors(TONES[state], token).text, marginBlockStart: 4 }}
    />
  );
};
