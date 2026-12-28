/** Dấu đạt, cần chú ý hoặc không đạt đặt trước một điều kiện. */
import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled } from "@ant-design/icons";
import { theme } from "antd";
import { useTranslation } from "react-i18next";

import type { ConditionState } from "@/types/status.types";
import { statusColors } from "@/utils/status/statusPalette";

const ICONS = { fail: CloseCircleFilled, ok: CheckCircleFilled, warn: ExclamationCircleFilled } as const;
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
