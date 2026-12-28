/**
 * Validates common API envelopes at the HTTP boundary.
 *
 * Domain payload validation remains the responsibility of each feature, while
 * this module rejects malformed common metadata and pagination structures.
 */

import type {
  BackendApiError,
  ApiResponse,
  PagedResponse,
  ResponseMeta,
  ErrorParams,
} from "@/types/api.types";

export const isRecord = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isParamPrimitive = (item: unknown): item is string | number | boolean =>
  typeof item === "string" || typeof item === "boolean" || (typeof item === "number" && Number.isFinite(item));

// Ignore malformed optional interpolation metadata without losing the legacy envelope.
// A list of primitives (e.g. ENUM_VALUE_INVALID `allowed`) becomes one readable string,
// so translations can interpolate it; lists holding anything else are dropped.
const readParams = (value: unknown): ErrorParams | undefined => {
  if (!isRecord(value)) return undefined;
  const params: Record<string, string | number | boolean> = {};
  for (const [key, item] of Object.entries(value)) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key) || key === "constructor" || key === "prototype") continue;
    if (isParamPrimitive(item)) params[key] = item;
    else if (Array.isArray(item) && item.length > 0 && item.every(isParamPrimitive)) params[key] = item.join(", ");
  }
  return params;
};

const readApiError = (value: unknown): BackendApiError | null => {
  if (
    !isRecord(value) ||
    (value.field !== null && typeof value.field !== "string") ||
    typeof value.code !== "string" ||
    typeof value.message !== "string"
  ) {
    return null;
  }

  return {
    field: value.field,
    code: value.code,
    message: value.message,
    ...(readParams(value.params) ? { params: readParams(value.params) } : {}),
  };
};

const isNonNegativeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1;

/** Reads the one-based `meta.pagination` block; malformed metadata invalidates the envelope. */
const readPaginationMeta = (value: unknown): ResponseMeta["pagination"] | null => {
  if (
    !isRecord(value) ||
    !isPositiveInteger(value.page) ||
    !isPositiveInteger(value.size) ||
    !isNonNegativeInteger(value.total) ||
    !isNonNegativeInteger(value.totalPages) ||
    typeof value.hasNext !== "boolean" ||
    typeof value.hasPrevious !== "boolean"
  ) {
    return null;
  }

  return {
    page: value.page,
    size: value.size,
    total: value.total,
    totalPages: value.totalPages,
    hasNext: value.hasNext,
    hasPrevious: value.hasPrevious,
  };
};

const readResponseMeta = (value: unknown): ResponseMeta | null => {
  if (
    !isRecord(value) ||
    typeof value.timestamp !== "string" ||
    typeof value.path !== "string" ||
    (value.requestId !== null && typeof value.requestId !== "string")
  ) {
    return null;
  }

  const base = {
    timestamp: value.timestamp,
    path: value.path,
    requestId: value.requestId,
  };

  if (value.pagination === undefined || value.pagination === null) {
    return base;
  }

  const pagination = readPaginationMeta(value.pagination);
  return pagination ? { ...base, pagination } : null;
};

export const readApiResponse = (
  value: unknown,
): ApiResponse<unknown> | null => {
  if (
    !isRecord(value) ||
    !("data" in value) ||
    value.data === undefined ||
    typeof value.success !== "boolean" ||
    typeof value.code !== "string" ||
    typeof value.message !== "string" ||
    !Array.isArray(value.errors)
  ) {
    return null;
  }

  const errors = value.errors.map(readApiError);
  const meta = readResponseMeta(value.meta);
  if (errors.some((error) => error === null) || meta === null) {
    return null;
  }

  return {
    success: value.success,
    code: value.code,
    message: value.message,
    data: value.data,
    errors: errors.filter((error): error is BackendApiError => error !== null),
    meta,
    ...(readParams(value.params) ? { params: readParams(value.params) } : {}),
  };
};

export const readPagedResponse = <TItem>(
  value: unknown,
): PagedResponse<TItem> | null => {
  if (
    !isRecord(value) ||
    !Array.isArray(value.items) ||
    !isNonNegativeInteger(value.totalItems) ||
    !isNonNegativeInteger(value.totalPages) ||
    !isPositiveInteger(value.currentPage) ||
    !isPositiveInteger(value.pageSize) ||
    value.pageSize > 100
  ) {
    return null;
  }

  // The common envelope can validate that `items` is an array, but only the
  // owning feature knows the runtime schema of each DTO in that array.
  const items = value.items as TItem[];

  return {
    items,
    totalItems: value.totalItems,
    totalPages: value.totalPages,
    currentPage: value.currentPage,
    pageSize: value.pageSize,
  };
};

/** Reads a list whose rows are in `data` and whose page counts are in `meta.pagination` of the raw envelope. */
export const readMetaPagedResponse = <TItem>(value: unknown): PagedResponse<TItem> | null => {
  const envelope = readApiResponse(value);
  const pagination = envelope?.meta.pagination;
  if (!envelope?.success || !pagination) return null;
  return readPagedResponse<TItem>({
    currentPage: pagination.page,
    items: envelope.data,
    pageSize: pagination.size,
    totalItems: pagination.total,
    totalPages: pagination.totalPages,
  });
};
