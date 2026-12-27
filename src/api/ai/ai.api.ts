import { backendHttp } from "@/api/backendRequest";
import type {
  AiDispatchRunResult,
  AiDispatchSession,
  AiDispatchSessionDetail,
  AiFeatures,
  AiRun,
  AiRunPage,
  DispatchState,
  LoadAiOverviewItem,
} from "@/types/ai/ai.types";
import type { PagedResponse } from "@/types/api.types";

export const aiEndpoints = {
  // Features / Config
  features: "/api/ai/features",
  config: "/api/ai/config",

  // Dispatch (Backend: POST /api/ai/dispatch/runs, POST /api/ai/dispatch/decisions/{id}/approve|reject)
  dispatchRuns: "/api/ai/dispatch/runs",
  dispatchSessions: "/api/ai/dispatch/sessions",
  dispatchSessionDetail: (sessionId: string) =>
    `/api/ai/dispatch/sessions/${encodeURIComponent(sessionId)}`,
  dispatchPending: "/api/ai/dispatch/pending",
  approveDecision: (decisionId: string) =>
    `/api/ai/dispatch/decisions/${encodeURIComponent(decisionId)}/approve`,
  rejectDecision: (decisionId: string) =>
    `/api/ai/dispatch/decisions/${encodeURIComponent(decisionId)}/reject`,
  cancelSession: (sessionId: string) =>
    `/api/ai/dispatch/sessions/${encodeURIComponent(sessionId)}/cancel`,

  // Load Status, Overview & Runs
  loadStatus: (loadId: string) => `/api/ai/loads/${encodeURIComponent(loadId)}/status`,
  loadsOverview: "/api/ai/loads/overview",
  runs: "/api/ai/runs",

  // Data gaps (Backend: AiGapController)
  gaps: "/api/ai/gaps",
  gapsCheck: "/api/ai/gaps/check",
  dismissGap: (gapId: string) => `/api/ai/gaps/${encodeURIComponent(gapId)}/dismiss`,
  answerGap: (gapId: string) => `/api/ai/gaps/${encodeURIComponent(gapId)}/answer`,
};

export const aiQueryKeys = {
  all: ["ai"] as const,
  features: (tenant?: string) => ["ai", tenant, "features"] as const,
  overview: (tenant: string | undefined, loadIds: string[]) =>
    ["ai", tenant, "loads", "overview", [...loadIds].sort().join(",")] as const,
  gaps: (tenant: string | undefined, loadId: string) =>
    ["ai", tenant, "loads", loadId, "gaps"] as const,
  sessions: (tenant: string | undefined, page: number, size: number) =>
    ["ai", tenant, "dispatch-sessions", { page, size }] as const,
  session: (tenant: string | undefined, sessionId: string) =>
    ["ai", tenant, "dispatch-sessions", sessionId] as const,
  runs: (tenant: string | undefined, loadId: string | undefined, page: number, size: number) =>
    ["ai", tenant, "runs", loadId ?? "all", { page, size }] as const,
};

export async function fetchAiFeatures(): Promise<AiFeatures> {
  try {
    const res = await backendHttp.get(aiEndpoints.features);
    const data = res.data?.data ?? res.data;
    return {
      enabled: Boolean(data?.dispatchOptimization ?? data?.dispatchEnabled ?? data?.enabled ?? false),
      dryRun: Boolean(data?.dryRun ?? false),
      dispatchOptimization: data?.dispatchOptimization,
      dispatchEnabled: data?.dispatchEnabled,
      autonomousModeLocked: data?.autonomousModeLocked,
      llmProvider: data?.llmProvider,
      activeModel: data?.activeModel,
      maxTokens: data?.maxTokens,
    };
  } catch {
    return {
      enabled: false,
      dryRun: false,
      dispatchOptimization: false,
      dispatchEnabled: false,
    };
  }
}

/**
 * Khởi chạy AI dispatch cho một Load qua backend thật.
 * POST /api/ai/dispatch/runs — backend luôn chạy HumanInTheLoop.
 */
export async function startAiDispatchRun(
  loadId: string,
  options: { maxSuggestions?: number; instructions?: string } = {},
): Promise<AiDispatchRunResult> {
  const res = await backendHttp.post(
    aiEndpoints.dispatchRuns,
    {
      loadId,
      mode: "HumanInTheLoop",
      maxSuggestions: options.maxSuggestions ?? 5,
      instructions: options.instructions?.trim() || undefined,
    },
  );
  return res.data?.data ?? res.data;
}

/** Các lần xếp xe, mới nhất trước. `page` bắt đầu từ 1 như bảng trên màn; API đếm từ 0. */
export async function fetchAiDispatchSessions(
  page: number,
  size: number,
  signal?: AbortSignal,
): Promise<PagedResponse<AiDispatchSession>> {
  const res = await backendHttp.get(aiEndpoints.dispatchSessions, {
    params: { page: page - 1, size },
    ...(signal ? { signal } : {}),
  });
  return res.data?.data ?? res.data;
}

export async function fetchAiDispatchSession(
  sessionId: string,
  signal?: AbortSignal,
): Promise<AiDispatchSessionDetail> {
  const res = await backendHttp.get(aiEndpoints.dispatchSessionDetail(sessionId), signal ? { signal } : {});
  const detail = res.data?.data ?? res.data;
  return { ...detail, decisions: Array.isArray(detail?.decisions) ? detail.decisions : [] };
}

export async function fetchLoadsAiOverview(
  loadIds: string[],
): Promise<Record<string, LoadAiOverviewItem>> {
  if (!loadIds || loadIds.length === 0) return {};
  const boundedIds = loadIds.slice(0, 100);

  const res = await backendHttp.post(
    aiEndpoints.loadsOverview,
    { loadIds: boundedIds },
  );
  const rawData = res.data?.data ?? res.data;
  if (Array.isArray(rawData)) {
    const map: Record<string, LoadAiOverviewItem> = {};
    for (const item of rawData as Array<Record<string, unknown>>) {
      if (item?.loadId) {
        const id = String(item.loadId);
        const blocking = Number(item.blockingGapsCount ?? item.blockingGaps) || 0;
        const dispatchStatus = String(item.dispatchStatus ?? "").toUpperCase();
        const latestRunResultCode = typeof item.latestRunResultCode === "string"
          ? item.latestRunResultCode
          : null;
        const dispatchState: DispatchState = dispatchStatus === "EXECUTED"
          ? "assigned"
          : dispatchStatus === "SUGGESTED"
            ? "ready"
            : latestRunResultCode === "EVIDENCE_UNAVAILABLE"
              ? "evidence_unavailable"
              : typeof item.dispatchState === "string"
                ? item.dispatchState as DispatchState
                : blocking > 0
                  ? "blocked_by_gap"
                  : "not_started";
        map[id] = {
          loadId: id,
          blockingGapsCount: blocking,
          dispatchState,
          dispatchStatus: typeof item.dispatchStatus === "string" ? item.dispatchStatus : undefined,
          latestRunStatus: typeof item.latestRunStatus === "string" ? item.latestRunStatus : null,
          latestRunResultCode,
          latestRunSummary: typeof item.latestRunSummary === "string" ? item.latestRunSummary : null,
        };
      }
    }
    return map;
  }
  return {};
}

export async function fetchAiRuns(
  loadId: string | undefined,
  page: number,
  size: number,
  signal?: AbortSignal,
): Promise<AiRunPage> {
  const res = await backendHttp.get(aiEndpoints.runs, {
    params: { loadId, page, size },
    ...(signal ? { signal } : {}),
  });
  const payload = res.data?.data ?? res.data ?? {};
  const rows: unknown[] = Array.isArray(payload) ? payload : Array.isArray(payload.items) ? payload.items : [];
  const items: AiRun[] = rows.map((raw) => {
    const row = raw as Record<string, unknown>;
    return {
      id: String(row.id ?? ""),
      loadId: row.loadId == null ? null : String(row.loadId),
      type: String(row.runType ?? row.type ?? ""),
      status: String(row.status ?? ""),
      model: String(row.modelName ?? row.model ?? ""),
      promptVersion: String(row.promptVersion ?? ""),
      tokens: Number(row.totalTokens ?? row.tokens ?? 0),
      cost: Number(row.estimatedCostUsd ?? row.cost ?? 0),
      latencyMs: Number(row.latencyMs ?? 0),
      error: row.errorMessage == null ? null : String(row.errorMessage),
      createdAt: String(row.createdAt ?? ""),
    };
  });
  return {
    items,
    totalItems: Number(payload.totalItems ?? items.length),
    totalPages: Number(payload.totalPages ?? 1),
    currentPage: Number(payload.currentPage ?? page + 1),
    pageSize: Number(payload.pageSize ?? size),
  };
}
