import { VALID_DISPATCH_FILTERS } from "@/constants/tms-flow/dispatchQueue";
import type { TmsQueueFilter } from "@/types/tms-flow/tmsFlow.types";

export const isValidDispatchFilter = (value: string | null): value is TmsQueueFilter =>
  value !== null && VALID_DISPATCH_FILTERS.includes(value as TmsQueueFilter);

/** Reads `?filter=`; anything missing or unknown falls back to "all". */
export const parseDispatchFilter = (value: string | null): TmsQueueFilter =>
  isValidDispatchFilter(value) ? value : "all";
