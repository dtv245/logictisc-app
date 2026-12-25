/** Metadata and formatters for Vietnamese TMS screens. */

import type {
  TmsAiSuggestionMetric,
  TmsLoadRiskReason,
  TmsOperationalStatus,
  TmsRiskLevel,
} from "@/types/tms-flow/tmsFlow.types";
import { DEFAULT_CURRENCY } from "@/constants/currency";
import { type DistanceUnit, formatDistance } from "@/utils/distance";

type PresentationTone = "success" | "processing" | "warning" | "error" | "neutral";

export const operationalStatusMeta: Record<
  TmsOperationalStatus,
  { label: string; tone: PresentationTone }
> = {
  open: { label: "Mới", tone: "neutral" },
  assigned: { label: "Đã phân công", tone: "processing" },
  dispatched: { label: "Đã điều phối", tone: "processing" },
  in_transit: { label: "Đang vận chuyển", tone: "processing" },
  delivered: { label: "Đã giao", tone: "success" },
  cancelled: { label: "Đã hủy", tone: "neutral" },
};

export const riskMeta: Record<
  TmsRiskLevel,
  { label: string; tone: PresentationTone }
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

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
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

export const formatTmsDate = (value?: string | null, fallback = "—"): string => {
  const date = safeDate(value);
  return date ? dateFormat.format(date) : fallback;
};

export const formatTmsTimeAndDate = (value?: string | null, fallback = "—"): string => {
  const date = safeDate(value);
  if (!date) return fallback;
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${hours}:${minutes} · ${day}/${month}/${year}`;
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

export const formatTmsMoney = (
  amount?: number | null,
  currency?: string | null,
): string => {
  if (amount == null) return "—";
  try {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: currency || DEFAULT_CURRENCY,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("vi-VN")} ${currency ?? ""}`.trim();
  }
};

export const formatTmsPercent = (ratio?: number | null): string =>
  ratio == null ? "—" : `${Math.round(ratio * 100)}%`;

/** Readable message for a failed request without leaking a response body. */
export const describeTmsError = (error: unknown): string =>
  error instanceof Error && error.message
    ? error.message
    : "Không thể hoàn tất yêu cầu.";

export interface SuggestionMetricItem {
  key: keyof TmsAiSuggestionMetric;
  label: string;
  value: string;
}

const hoursVi = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Các chỉ số của gợi ý dưới dạng nhãn + giá trị đã định dạng (km, %, giờ). */
export const suggestionMetricItems = (
  metrics?: TmsAiSuggestionMetric,
): SuggestionMetricItem[] => {
  if (!metrics) return [];
  const items: SuggestionMetricItem[] = [];
  if (metrics.deadheadMiles != null) {
    items.push({ key: "deadheadMiles", label: "Quãng đường rỗng", value: formatTmsDistance(metrics.deadheadMiles) });
  }
  if (metrics.totalDistanceMiles != null) {
    items.push({ key: "totalDistanceMiles", label: "Tổng quãng đường", value: formatTmsDistance(metrics.totalDistanceMiles) });
  }
  if (metrics.onTimeProbability != null) {
    items.push({ key: "onTimeProbability", label: "Đúng khung giờ", value: formatTmsPercent(metrics.onTimeProbability) });
  }
  if (metrics.expectedMarginRatio != null) {
    items.push({ key: "expectedMarginRatio", label: "Biên lợi nhuận", value: formatTmsPercent(metrics.expectedMarginRatio) });
  }
  if (metrics.hosRemainingHours != null) {
    items.push({ key: "hosRemainingHours", label: "Giờ lái còn lại", value: `${hoursVi.format(metrics.hosRemainingHours)} giờ` });
  }
  return items;
};

export const describeSuggestionMetrics = (
  metrics?: TmsAiSuggestionMetric,
): string[] => suggestionMetricItems(metrics).map(({ label, value }) => `${label} ${value}`);

const numberVi = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });

/** Điểm gốc của gợi ý; trả null khi backend không gửi hoặc không phải số. */
export const formatSuggestionScore = (score?: number | string | null): string | null => {
  if (score == null || score === "") return null;
  const numeric = Number(score);
  return Number.isFinite(numeric) ? numberVi.format(numeric) : String(score);
};

const CONFIDENCE_LABELS: Record<string, string> = { HIGH: "Cao", MEDIUM: "Trung bình", LOW: "Thấp" };

/** Độ tin cậy gốc: tỉ lệ 0–1 → %, mã HIGH/MEDIUM/LOW → tiếng Việt. */
export const formatSuggestionConfidence = (confidence?: number | string | null): string | null => {
  if (confidence == null || confidence === "") return null;
  const text = String(confidence).trim();
  const label = CONFIDENCE_LABELS[text.toUpperCase()];
  if (label) return label;
  const numeric = Number(text);
  if (!Number.isFinite(numeric)) return text;
  return numeric >= 0 && numeric <= 1 ? formatTmsPercent(numeric) : numberVi.format(numeric);
};

export const formatTmsRiskReason = (reason: TmsLoadRiskReason): string => {
  switch (reason.code) {
    case "OPEN_EXCEPTION": {
      const detail = [reason.exceptionType, reason.exceptionReason]
        .filter((part): part is string => Boolean(part && part.trim()))
        .join(": ");
      return detail ? `Sự cố chưa xử lý (${detail})` : "Sự cố chưa xử lý";
    }
    case "PICKUP_OVERDUE":
      return reason.dueAt
        ? `Quá hạn lấy hàng (${formatTmsDateTime(reason.dueAt)})`
        : "Quá hạn lấy hàng chưa ghi nhận";
    case "DELIVERY_OVERDUE":
      return reason.dueAt
        ? `Quá hạn giao hàng (${formatTmsDateTime(reason.dueAt)})`
        : "Quá hạn giao hàng chưa hoàn tất";
    default:
      return reason.message;
  }
};
