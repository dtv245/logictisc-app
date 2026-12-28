/** Metadata and formatters for Vietnamese TMS screens. */

import { type DistanceUnit, formatDistance } from "@/utils/formatters/distance";

export const formatTmsDistance = (
  distance?: number | null,
  unit: DistanceUnit = "km",
): string =>
  formatDistance(distance, "mi", {
    displayUnit: unit,
    locale: "vi-VN",
    maximumFractionDigits: 1,
  });
