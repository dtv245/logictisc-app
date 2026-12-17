import type { TmsQueueCounts, TmsQueueFilter } from "@/types/tms-flow/tmsFlow.types";

/** Filter chips shown above the dispatch queue, in display order. */
export const DISPATCH_QUEUE_FILTERS: Array<{
  value: TmsQueueFilter;
  labelKey: string;
  countKey?: keyof TmsQueueCounts;
}> = [
  { value: "all", labelKey: "all", countKey: "all" },
  { value: "at-risk", labelKey: "atRisk", countKey: "atRisk" },
  { value: "unassigned", labelKey: "unassigned", countKey: "unassigned" },
  { value: "ai-pending", labelKey: "aiPending", countKey: "approvals" },
  { value: "overdue", labelKey: "overdue" },
  { value: "in-transit", labelKey: "inTransit" },
];

/** Every `?filter=` value the dispatch page accepts. */
export const VALID_DISPATCH_FILTERS: readonly TmsQueueFilter[] = [
  "all", "at-risk", "unassigned", "approvals", "overdue", "ai-pending", "in-transit",
];

/** Load the next page when the queue is scrolled this close to its end. */
export const QUEUE_SCROLL_THRESHOLD_PX = 120;
