import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { formatTmsDistance } from "@/utils/tms-flow/presentation";

export type SuggestionAssessmentLevel = "verySuitable" | "suitable" | "consider" | "unknown";

/**
 * Provisional display bands only. They have not been calibrated against
 * production dispatch outcomes and should be revisited with operational data.
 */
export const SUGGESTION_SCORE_THRESHOLDS = {
  verySuitable: 80,
  suitable: 60,
} as const;

export function assessSuggestionScore(
  score: TmsAiSuggestion["score"],
): SuggestionAssessmentLevel {
  if (score == null || score === "") return "unknown";
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore)) return "unknown";
  if (numericScore >= SUGGESTION_SCORE_THRESHOLDS.verySuitable) return "verySuitable";
  if (numericScore >= SUGGESTION_SCORE_THRESHOLDS.suitable) return "suitable";
  return "consider";
}

export function assessSuggestionConfidence(
  confidence?: string | number | null,
): SuggestionAssessmentLevel {
  if (confidence == null) return "unknown";
  if (typeof confidence === "number") {
    if (confidence >= 0.8) return "verySuitable";
    if (confidence >= 0.6) return "suitable";
    return "consider";
  }
  const str = String(confidence).trim().toUpperCase();
  switch (str) {
    case "HIGH":
      return "verySuitable";
    case "MEDIUM":
      return "suitable";
    case "LOW":
      return "consider";
    default: {
      const num = Number(str);
      if (Number.isFinite(num)) {
        if (num >= 0.8) return "verySuitable";
        if (num >= 0.6) return "suitable";
        return "consider";
      }
      return "unknown";
    }
  }
}

const ISO_DATE_TIME = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?/g;
const MILES = /(\d+(?:\.\d+)?)\s*mi\b/g;
const DISPLAY_TIME_ZONE = "Asia/Ho_Chi_Minh";

/** "HH:mm · DD/MM/YYYY" in Vietnam time, whatever the browser's zone. */
export function formatReasoningDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: DISPLAY_TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.hour}:${parts.minute} · ${parts.day}/${parts.month}/${parts.year}`;
}

/**
 * The backend writes reasoning as "ETA 2026-11-20T17:59:18Z; chạy rỗng 118.1 mi; …".
 * Show the time in Vietnam time, the distances in km like the rest of Điều phối,
 * and drop the separator left at the end of each line.
 */
export function formatSuggestionReasoningLine(line: string): string {
  return line
    .replace(ISO_DATE_TIME, (iso) => formatReasoningDateTime(iso))
    .replace(MILES, (_match, miles: string) => formatTmsDistance(Number(miles)))
    .replace(/\s*;\s*$/, "")
    .trim();
}

export function summarizeSuggestionReasoning(reasoning: string): string[] {
  return reasoning
    .split(/(?<=[.!?;])\s+|\n+/)
    .map((sentence) => formatSuggestionReasoningLine(sentence.trim()))
    .filter(Boolean)
    .slice(0, 3);
}
