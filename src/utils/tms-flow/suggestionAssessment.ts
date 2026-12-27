import { formatTmsDistance } from "@/utils/tms-flow/presentation";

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
