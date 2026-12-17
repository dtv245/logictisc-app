/**
 * Converts user percentage (0-100) to backend ratio (0.0-1.0) with max 6 decimal places.
 */
export const percentToRatio = (percent: number | null | undefined): number | null => {
  if (percent === null || percent === undefined || Number.isNaN(percent)) {
    return null;
  }
  const ratio = percent / 100;
  return Number(ratio.toFixed(6));
};

/**
 * Converts backend ratio (0.0-1.0) to user display percentage (0-100).
 */
export const ratioToPercent = (ratio: number | null | undefined): number | null => {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) {
    return null;
  }
  return Number((ratio * 100).toFixed(4));
};

/**
 * Formats ratio as display percentage string, e.g. 0.25 -> "25%"
 */
export const formatPercentDisplay = (ratio: number | null | undefined): string => {
  const percent = ratioToPercent(ratio);
  if (percent === null) return "-";
  return `${percent}%`;
};
