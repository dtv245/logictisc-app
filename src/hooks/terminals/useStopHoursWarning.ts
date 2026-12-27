/** Nhắc khi giờ hẹn nằm ngoài giờ mở cửa của kho đã chọn. Chỉ nhắc, không chặn lưu. */
import { useOne } from "@refinedev/core";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import type { Terminal } from "@/types/terminals/terminal.types";
import { isOpenAt, terminalHours } from "@/utils/terminals/terminalDisplay";

const STALE_MS = 5 * 60_000;

export const useStopHoursWarning = (terminalId: string | undefined, appointment: unknown): string | null => {
  const { t } = useTranslation();
  const terminal = useOne<Terminal>({
    id: terminalId ?? "",
    queryOptions: { enabled: Boolean(terminalId), staleTime: STALE_MS },
    resource: "terminals",
  }).data?.data;
  if (!terminal || !terminalId || typeof appointment !== "string") return null;

  const time = dayjs(appointment);
  const hours = terminalHours(terminal);
  if (!hours || !time.isValid() || isOpenAt(hours, time.format("HH:mm"))) return null;
  return t("terminals.closedAt", { ...hours, name: terminal.name });
};
