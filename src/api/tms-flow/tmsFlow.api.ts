/**
 * Real TMS operations API.
 *
 * Uses the existing logistics endpoints; no demo gateway or fixture remains.
 * Query keys are tenant-scoped so switching tenants cannot reuse another
 * tenant's cached loads.
 */

import axios from "axios";

import { backendHttp, transportError } from "@/api/backendRequest";
import {
  TMS_LOAD_PAGE_SIZE,
  TMS_MAX_LOAD_PAGES,
  TMS_MAX_TERMINAL_PAGES,
  TMS_MAX_TRUCK_PAGES,
} from "@/constants/tms";
import type { EmployeeResponse } from "@/types/employees/employee.dto";
import type { LoadResponse } from "@/types/loads/load.dto";
import type { PagedResponse } from "@/types/api.types";
import type { TerminalResponse } from "@/types/terminals/terminal.dto";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import type {
  TmsAiLoadStatus,
  TmsAiSuggestion,
  TmsLoadCollection,
  TmsLoadTimeline,
  TmsOperationalRiskLoadDto,
  TmsTruckCollection,
} from "@/types/tms-flow/tmsFlow.types";

export const tmsEndpoints = {
  loads: "/api/loads",
  dispatchRiskLoads: "/api/loads/dispatch-board/risk",
  dispatchUnassignedLoads: "/api/loads/dispatch-board/unassigned",
  load: (loadId: string) => `/api/loads/${encodeURIComponent(loadId)}`,
  loadTimeline: (loadId: string) =>
    `/api/loads/${encodeURIComponent(loadId)}/timeline`,
  trips: "/api/trips",
  trucks: "/api/trucks",
  terminals: "/api/terminals",
  truck: (truckId: string) => `/api/trucks/${encodeURIComponent(truckId)}`,
  driver: (driverId: string) => `/api/drivers/${encodeURIComponent(driverId)}`,
  pendingSuggestions: "/api/ai/dispatch/pending",
  loadAiOverview: "/api/ai/loads/overview",
  approveDecision: (decisionId: string) =>
    `/api/ai/dispatch/decisions/${encodeURIComponent(decisionId)}/approve`,
  rejectDecision: (decisionId: string) =>
    `/api/ai/dispatch/decisions/${encodeURIComponent(decisionId)}/reject`,
} as const;

export const tmsKeys = {
  all: ["tms"] as const,
  // Keep pre-live/mock queue cache entries from being rendered after switching
  // dispatch to the real loads endpoint.
  loads: (tenant: string | undefined) => ["tms", tenant ?? "tenant", "loads", "live"] as const,
  infiniteLoads: (
    tenant: string | undefined,
    pageSize: number = TMS_LOAD_PAGE_SIZE,
  ) => ["tms", tenant ?? "tenant", "loads", "infinite", pageSize] as const,
  infiniteRiskLoads: (
    tenant: string | undefined,
    pageSize: number = 20,
  ) => ["tms", tenant ?? "tenant", "loads", "dispatch-board-risk", pageSize] as const,
  infiniteUnassignedLoads: (
    tenant: string | undefined,
    pageSize: number = 20,
  ) => ["tms", tenant ?? "tenant", "loads", "dispatch-board-unassigned", pageSize] as const,
  trucks: (tenant: string | undefined) => ["tms", tenant ?? "tenant", "trucks"] as const,
  terminals: (tenant: string | undefined) => ["tms", tenant ?? "tenant", "terminals"] as const,
  pending: (tenant: string | undefined) =>
    ["tms", tenant ?? "tenant", "pending-suggestions"] as const,
  aiStatuses: (tenant: string | undefined, loadIds: readonly string[]) =>
    [
      "tms",
      tenant ?? "tenant",
      "ai-statuses",
      [...loadIds].sort().join(","),
    ] as const,
  load: (tenant: string | undefined, loadId: string) =>
    ["tms", tenant ?? "tenant", "load", loadId] as const,
  timeline: (tenant: string | undefined, loadId: string) =>
    ["tms", tenant ?? "tenant", "timeline", loadId] as const,
};

export class TmsApiError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(
    message: string,
    options: { status?: number; code?: string; details?: unknown } = {},
  ) {
    super(message);
    this.name = "TmsApiError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}

const unwrap = <T>(payload: unknown): T => {
  const record = payload as { data?: unknown } | null;
  return (record && "data" in record ? record.data : payload) as T;
};

const toApiError = (error: unknown): TmsApiError => {
  if (error instanceof TmsApiError) return error;
  const cause = transportError(error);
  if (axios.isAxiosError(cause)) {
    const body = cause.response?.data as
      | { code?: string; message?: string; error?: string; details?: unknown }
      | undefined;
    return new TmsApiError(
      body?.message ?? body?.error ?? cause.message,
      {
        status: cause.response?.status,
        ...(body?.code ? { code: body.code } : {}),
        ...(body?.details !== undefined ? { details: body.details } : {}),
      },
    );
  }
  return new TmsApiError(error instanceof Error ? error.message : "TMS request failed");
};

/**
 * Only a missing optional route (404) may fall back to the load list.
 * 401/403 mean the caller is not authorized and 5xx means the server is
 * failing — silently replacing those with client-side data would hide a real
 * outage or an authorization problem.
 */
export const isEndpointNotFoundError = (error: unknown): boolean =>
  error instanceof TmsApiError && error.status === 404;

const getPage = async <T>(
  url: string,
  params: Record<string, unknown>,
): Promise<PagedResponse<T>> => {
  try {
    const response = await backendHttp.get(url, {
      params,
    });
    const page = unwrap<Partial<PagedResponse<T>>>(response.data);
    return {
      items: Array.isArray(page.items) ? page.items : [],
      totalItems: Number(page.totalItems ?? 0),
      totalPages: Number(page.totalPages ?? 0),
      currentPage: Number(page.currentPage ?? params.page ?? 1),
      pageSize: Number(page.pageSize ?? params.pageSize ?? 100),
    };
  } catch (error) {
    throw toApiError(error);
  }
};

/** Single page of loads for incremental / infinite scroll on Dispatch. */
export const fetchLoadsPage = (
  page: number,
  pageSize: number = TMS_LOAD_PAGE_SIZE,
): Promise<PagedResponse<LoadResponse>> =>
  getPage<LoadResponse>(tmsEndpoints.loads, {
    page,
    pageSize,
  });

/**
 * Single page of at-risk loads from `GET /api/loads/dispatch-board/risk`
 * (unresolved exceptions, pickup overdue, or delivery overdue).
 */
export const fetchDispatchRiskLoadsPage = (
  page: number,
  pageSize: number = 20,
): Promise<PagedResponse<TmsOperationalRiskLoadDto>> =>
  getPage<TmsOperationalRiskLoadDto>(tmsEndpoints.dispatchRiskLoads, {
    page,
    pageSize,
  });

/**
 * Single page of unassigned loads from `GET /api/loads/dispatch-board/unassigned`
 * (`assigned_truck_id IS NULL`).
 */
export const fetchDispatchUnassignedLoadsPage = (
  page: number,
  pageSize: number = 20,
): Promise<PagedResponse<LoadResponse>> =>
  getPage<LoadResponse>(tmsEndpoints.dispatchUnassignedLoads, {
    page,
    pageSize,
  });

const collectAllPages = async <T>(
  url: string,
  maxPages: number,
): Promise<{ items: T[]; truncated: boolean; totalItems: number }> => {
  const items: T[] = [];
  let totalItems = 0;
  let truncated = false;

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await getPage<T>(url, {
      page,
      pageSize: 100,
    });
    totalItems = result.totalItems;
    items.push(...result.items);
    if (result.items.length < 100 || page >= result.totalPages) break;
    if (page === maxPages) truncated = true;
  }

  return { items, truncated, totalItems };
};

/** All loads the current tenant can list, capped to keep the fallback bounded. */
export const fetchAllLoads = (): Promise<TmsLoadCollection> =>
  collectAllPages<LoadResponse>(tmsEndpoints.loads, TMS_MAX_LOAD_PAGES);

/** All trucks with their last known coordinates. */
export const fetchAllTrucks = (): Promise<TmsTruckCollection> =>
  collectAllPages<TruckResponse>(tmsEndpoints.trucks, TMS_MAX_TRUCK_PAGES);

/** All terminals (kho, cảng, ga…) with the coordinates entered on the terminal form. */
export const fetchAllTerminals = (): Promise<{ items: TerminalResponse[]; truncated: boolean; totalItems: number }> =>
  collectAllPages<TerminalResponse>(tmsEndpoints.terminals, TMS_MAX_TERMINAL_PAGES);

/**
 * Safety cap (pages of 100) when resolving which truck a driver is assigned to.
 *
 * `GET /api/trucks` has no driver filter (search matches number/VIN/plate only),
 * so the driver profile has to scan pages until it finds the driver. The scan
 * stops early; 20 pages covers 2.000 trucks, far above the current fleet.
 */
export const DRIVER_TRUCK_SCAN_PAGE_LIMIT = 20;

/**
 * Find the truck whose main or secondary driver is `driverId`.
 *
 * Returns `null` when the driver is not assigned to any truck (or when the
 * fleet exceeds the scan cap). Errors from the API are rethrown as TmsApiError
 * so the caller can distinguish "no truck" from "request failed".
 */
export const findTruckForDriver = async (
  driverId: string,
): Promise<TruckResponse | null> => {
  for (let page = 1; page <= DRIVER_TRUCK_SCAN_PAGE_LIMIT; page += 1) {
    const result = await getPage<TruckResponse>(tmsEndpoints.trucks, {
      page,
      pageSize: 100,
    });
    const found = result.items.find(
      (truck) =>
        truck.mainDriverId === driverId || truck.secondaryDriverId === driverId,
    );
    if (found) return found;
    if (
      result.items.length < 100 ||
      (result.totalPages > 0 && page >= result.totalPages)
    ) {
      return null;
    }
  }
  return null;
};

export const fetchLoad = async (loadId: string): Promise<LoadResponse> => {
  try {
    const response = await backendHttp.get(tmsEndpoints.load(loadId));
    return unwrap<LoadResponse>(response.data);
  } catch (error) {
    throw toApiError(error);
  }
};

export const fetchLoadTimeline = async (
  loadId: string,
): Promise<TmsLoadTimeline> => {
  try {
    const response = await backendHttp.get(tmsEndpoints.loadTimeline(loadId));
    return unwrap<TmsLoadTimeline>(response.data);
  } catch (error) {
    throw toApiError(error);
  }
};

export const fetchTruck = async (truckId: string): Promise<TruckResponse> => {
  try {
    const response = await backendHttp.get(tmsEndpoints.truck(truckId));
    return unwrap<TruckResponse>(response.data);
  } catch (error) {
    throw toApiError(error);
  }
};

export const fetchDriver = async (driverId: string): Promise<EmployeeResponse> => {
  try {
    const response = await backendHttp.get(tmsEndpoints.driver(driverId));
    return unwrap<EmployeeResponse>(response.data);
  } catch (error) {
    throw toApiError(error);
  }
};

export const fetchPendingSuggestions = async (): Promise<TmsAiSuggestion[]> => {
  try {
    const suggestions: TmsAiSuggestion[] = [];
    let page = 0;
    while (true) {
      const response = await backendHttp.get(tmsEndpoints.pendingSuggestions, {
        params: { page, size: 100 },
      });
      const data = unwrap<unknown>(response.data);
      if (!Array.isArray(data)) return suggestions;
      suggestions.push(...(data as TmsAiSuggestion[]));
      const pagination = (response.data as { meta?: { pagination?: { hasNext?: boolean } } })
        .meta?.pagination;
      if (pagination?.hasNext !== true) return suggestions;
      page += 1;
    }
  } catch (error) {
    throw toApiError(error);
  }
};

/** Resolves which load each pending decision belongs to (max 100 ids per call). */
export const fetchLoadAiStatuses = async (
  loadIds: readonly string[],
): Promise<TmsAiLoadStatus[]> => {
  const bounded = [...new Set(loadIds)].slice(0, 100);
  if (bounded.length === 0) return [];
  try {
    const response = await backendHttp.post(
      tmsEndpoints.loadAiOverview,
      { loadIds: bounded },
    );
    const data = unwrap<unknown>(response.data);
    return Array.isArray(data) ? (data as TmsAiLoadStatus[]) : [];
  } catch (error) {
    throw toApiError(error);
  }
};

export const approveSuggestion = async (
  decisionId: string,
  notes?: string,
): Promise<TmsAiSuggestion> => {
  try {
    const response = await backendHttp.post(
      tmsEndpoints.approveDecision(decisionId),
      notes?.trim() ? { notes: notes.trim() } : {},
    );
    return unwrap<TmsAiSuggestion>(response.data);
  } catch (error) {
    throw toApiError(error);
  }
};

export const rejectSuggestion = async (
  decisionId: string,
  reason: string,
): Promise<TmsAiSuggestion> => {
  try {
    const response = await backendHttp.post(
      tmsEndpoints.rejectDecision(decisionId),
      { reason: reason.trim() },
    );
    return unwrap<TmsAiSuggestion>(response.data);
  } catch (error) {
    throw toApiError(error);
  }
};
