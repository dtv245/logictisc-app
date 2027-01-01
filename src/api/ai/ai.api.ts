import { backendHttp } from "@/api/backendRequest";
import type {
  AiDispatchRunResult,
  AiDispatchSession,
  AiDispatchSessionDetail,
  AiFeatures,
  DispatchState,
  LoadAiOverviewItem,
} from "@/types/ai/ai.types";
import type { AiRun, AiRunFilter, AiSettings } from "@/types/ai/aiSettings.types";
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
  runs: (tenant: string | undefined, filter: AiRunFilter) => ["ai", tenant, "runs", filter] as const,
  settings: (tenant: string | undefined) => ["ai", tenant, "settings"] as const,
  provider: (tenant: string | undefined) => ["ai", tenant, "provider"] as const,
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

/** Cài đặt AI đang có hiệu lực. Khác `fetchAiFeatures`: lỗi được ném ra để màn báo và cho tải lại. */
export async function fetchAiSettings(signal?: AbortSignal): Promise<AiSettings> {
  const options = signal ? { signal } : {};
  const [config, features] = await Promise.all([
    backendHttp.get(aiEndpoints.config, options),
    backendHttp.get(aiEndpoints.features, options),
  ]);
  const server = config.data?.data ?? config.data;
  const company = features.data?.data ?? features.data;
  const provider = company.llmProvider && company.llmProvider !== "None" ? company.llmProvider : undefined;
  return {
    cooldownMinutes: company.cooldownMinutes,
    defaults: { dispatchEnabled: server.dispatchEnabled, gapEnabled: server.gapEnabled },
    dispatchEnabled: company.dispatchOptimization,
    gapEnabled: company.gapDetection,
    isAutonomousLocked: company.autonomousModeLocked,
    maxAsks: company.maxAsks,
    maxTokens: company.maxTokens,
    ...(provider ? { model: company.activeModel || undefined, provider } : {}),
  };
}

const toAiRun = (row: Record<string, unknown>): AiRun => {
  const optional = (value: unknown) => (value ? String(value) : undefined);
  return {
    createdAt: String(row.createdAt ?? ""),
    error: optional(row.errorMessage),
    id: String(row.id),
    inputTokens: Number(row.inputTokens ?? 0),
    latencyMs: Number(row.latencyMs ?? 0),
    loadId: optional(row.loadId),
    model: optional(row.modelName),
    outputTokens: Number(row.outputTokens ?? 0),
    source: String(row.promptVersion ?? ""),
    status: String(row.status ?? ""),
    summary: optional(row.resultSummary),
    type: String(row.runType ?? ""),
  };
};

/** Nhật ký các lần AI chạy, mới nhất trước. API đếm trang từ 0. */
export async function fetchAiRuns(
  { page, size, status, type }: AiRunFilter,
  signal?: AbortSignal,
): Promise<{ items: AiRun[]; totalItems: number }> {
  const res = await backendHttp.get(aiEndpoints.runs, {
    params: { page: page - 1, size, status, type },
    ...(signal ? { signal } : {}),
  });
  const payload = res.data?.data ?? res.data;
  return { items: (payload.items as Record<string, unknown>[]).map(toAiRun), totalItems: Number(payload.totalItems) };
}
