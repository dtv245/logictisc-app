/** Chữ của một dòng nhật ký AI, dùng chung cho bảng và ngăn chi tiết. */
import { useTranslation } from "react-i18next";

import { translateOptional } from "@/locales";
import type { AiRun } from "@/types/ai/aiSettings.types";
import { aiRunSent, gapCounts } from "@/utils/ai/aiRunLog";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

export const useAiRunText = () => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const text = (key: string, values?: Record<string, unknown>) => t(`aiSettings.log.${key}`, values);
  const number = (value: number, maximumFractionDigits = 0) => value.toLocaleString(locale, { maximumFractionDigits });
  const at = (value: string, format: Intl.DateTimeFormatOptions) => (value ? formatDateTime(value, { format, locale }) : "—");

  return {
    day: ({ createdAt }: AiRun) => at(createdAt, { day: "2-digit", month: "2-digit", year: "numeric" }),
    latency: ({ latencyMs }: AiRun) => text("seconds", { value: number(latencyMs / 1000, 1) }),
    number,
    sent: (run: AiRun) => text(`sent.${aiRunSent(run)}`),
    summary: (run: AiRun) => {
      const counts = gapCounts(run.summary);
      return counts ? text("gapResult", counts) : (run.error ?? run.summary ?? "—");
    },
    text,
    time: ({ createdAt }: AiRun) => at(createdAt, { hour: "2-digit", hourCycle: "h23", minute: "2-digit" }),
    type: ({ type }: AiRun) => translateOptional(i18n, (key) => t(key), `aiSettings.log.types.${type}`, type),
  };
};
