/** Metadata and formatters for Vietnamese TMS screens. */

import type {
  TmsOperationalStatus,
  TmsRiskLevel,
} from "@/types/tms-flow/tmsFlow.types";
import type { StatusTone } from "@/types/status.types";
import { type DistanceUnit, formatDistance } from "@/utils/distance";

export const operationalStatusMeta: Record<
  TmsOperationalStatus,
  { label: string; tone: StatusTone }
> = {
  open: { label: "Mới", tone: "warning" },
  assigned: { label: "Đã phân công", tone: "processing" },
  dispatched: { label: "Đã điều phối", tone: "processing" },
  in_transit: { label: "Đang vận chuyển", tone: "moving" },
  delivered: { label: "Đã giao", tone: "success" },
  cancelled: { label: "Đã hủy", tone: "neutral" },
};

export const riskMeta: Record<
  TmsRiskLevel,
  { label: string; tone: StatusTone }
> = {
  none: { label: "Đúng kế hoạch", tone: "neutral" },
  at_risk: { label: "Có rủi ro", tone: "warning" },
  delayed: { label: "Quá hạn", tone: "error" },
};

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const safeDate = (value?: string | null): Date | undefined => {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

export const formatTmsDateTime = (value?: string | null, fallback = "—"): string => {
  const date = safeDate(value);
  return date ? dateTimeFormat.format(date) : fallback;
};

export const formatTmsDistance = (
  distance?: number | null,
  unit: DistanceUnit = "km",
): string =>
  formatDistance(distance, "mi", {
    displayUnit: unit,
    locale: "vi-VN",
    maximumFractionDigits: 1,
  });

/** Readable message for a failed request without leaking a response body. */
export const describeTmsError = (error: unknown): string =>
  error instanceof Error && error.message
    ? error.message
    : "Không thể hoàn tất yêu cầu.";
