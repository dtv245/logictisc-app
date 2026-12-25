/** Khóa nhãn của thẻ lô ưu tiên, dưới `dashboard.opsView.panels.priority`. */
export const priorityLabelKeys = [
  "title",
  "unavailableHint",
  "window",
  "eta",
  "detour",
  "noDetour",
  "route",
  "driver",
  "speed",
  "reefer",
  "fuel",
  "load",
  "pallets",
  "set",
  "previous",
  "next",
  "truckAlt",
  "riskCount",
  "late",
  "ahead",
  "onTime",
  "etaPrefix",
  "viewDetail",
] as const;

export type PriorityShipmentLabels = Record<(typeof priorityLabelKeys)[number], string>;
