/**
 * DUP-01: the one plain-text formatter for a duration given in minutes.
 * Missing or non-finite input renders "—"; negative input clamps to 0.
 */
export const formatDurationMinutes = (
  minutes: number | null | undefined,
  locale = "vi",
): string => {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return "—";
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const remaining = total % 60;
  if (locale.startsWith("en")) {
    if (hours === 0) return `${remaining}m`;
    return remaining === 0 ? `${hours}h` : `${hours}h ${remaining}m`;
  }
  if (locale.startsWith("ja")) {
    if (hours === 0) return `${remaining}分`;
    return remaining === 0 ? `${hours}時間` : `${hours}時間${remaining}分`;
  }
  if (hours === 0) return `${remaining} phút`;
  return remaining === 0 ? `${hours} giờ` : `${hours} giờ ${remaining} phút`;
};
