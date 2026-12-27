/** Metadata and formatters for Vietnamese TMS screens. */

import { type DistanceUnit, formatDistance } from "@/utils/distance";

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
