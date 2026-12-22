import { backendHttp, transportError } from "@/api/backendRequest";
import type {
  AiCapabilities,
  AiDispatchCandidate,
  AiDispatchRunResult,
  AiFeatures,
  AiGap,
  AiGapAnswerPayload,
  AiGapCheckResult,
  AiGapSummary,
  AiRun,
  AiRunPage,
  DecisionStatus,
  DispatchState,
  LoadAiDispatchResponse,
  LoadAiOverviewItem,
  RejectDispatchPayload,
} from "@/types/ai/ai.types";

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

  // Fallback aliases
  loadDispatch: (loadId: string) => `/api/ai/loads/${encodeURIComponent(loadId)}/status`,
  approveSuggestion: (decisionId: string) =>
    `/api/ai/dispatch/decisions/${encodeURIComponent(decisionId)}/approve`,
  rejectSuggestion: (decisionId: string) =>
    `/api/ai/dispatch/decisions/${encodeURIComponent(decisionId)}/reject`,
  overview: "/api/ai/loads/overview",
};

export const aiQueryKeys = {
  all: ["ai"] as const,
  features: (tenant?: string) => ["ai", tenant, "features"] as const,
  loadDispatch: (tenant: string | undefined, loadId: string) =>
    ["ai", tenant, "loads", loadId, "dispatch"] as const,
  overview: (tenant: string | undefined, loadIds: string[]) =>
    ["ai", tenant, "loads", "overview", [...loadIds].sort().join(",")] as const,
  gaps: (tenant: string | undefined, loadId: string) =>
    ["ai", tenant, "loads", loadId, "gaps"] as const,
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

interface BackendLoadStatusView {
  loadId?: string;
  blockingGapsCount?: number;
  dispatchStatus?: string;
  latestSessionId?: string | null;
  latestDecisionId?: string | null;
  suggestedTruckId?: string | null;
  suggestedTruckNumber?: string | null;
  latestRunId?: string | null;
  latestRunStatus?: string | null;
  latestRunResultCode?: string | null;
  latestRunSummary?: string | null;
  latestRunAt?: string | null;
  capabilities?: AiCapabilities;
}

interface BackendDecision {
  decisionId?: string;
  id?: string;
  loadId?: string;
  rank?: number | null;
  truckId?: string;
  truckNumber?: string | null;
  driverId?: string;
  driverName?: string | null;
  score?: number | string | null;
  confidence?: string;
  reasoning?: string;
  metrics?: AiDispatchCandidate["metrics"];
  status?: string;
}

const mapOptionalNumber = (value: number | string | null | undefined): number | null | undefined => {
  if (value === null || value === undefined) return value;
  if (typeof value === "string" && value.trim() === "") return undefined;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const mapBackendDecision = (raw: BackendDecision): AiDispatchCandidate => {
  const decisionId = String(raw.decisionId ?? raw.id ?? "");
  return {
    id: decisionId,
    decisionId,
    loadId: raw.loadId ? String(raw.loadId) : undefined,
    rank: mapOptionalNumber(raw.rank),
    truckId: String(raw.truckId ?? ""),
    truckNumber: String(raw.truckNumber ?? raw.truckId ?? ""),
    driverId: String(raw.driverId ?? ""),
    driverName: String(raw.driverName ?? raw.driverId ?? ""),
    score: mapOptionalNumber(raw.score),
    metrics: raw.metrics,
    reasoning: String(raw.reasoning ?? ""),
    confidence: typeof raw.confidence === "string" ? raw.confidence : undefined,
    status: String(raw.status ?? "PENDING") as DecisionStatus,
  };
};

/**
 * Đọc trạng thái AI của một Load từ backend thật.
 *
 * `/api/ai/loads/{loadId}/status` chỉ trả trạng thái tổng hợp, không trả danh
 * sách ứng viên. Khi có quyết định đang chờ duyệt, FE đọc thêm session detail
 * để lấy các suggestion thật (không tự bịa ứng viên).
 */
export async function fetchLoadAiDispatch(loadId: string): Promise<LoadAiDispatchResponse> {
  const res = await backendHttp.get(aiEndpoints.loadStatus(loadId));
  const status = (res.data?.data ?? res.data) as BackendLoadStatusView;

  const blockingGapCount = Number(status.blockingGapsCount ?? 0);
  const backendDispatch = String(status.dispatchStatus ?? "UNASSIGNED").toUpperCase();
  const latestRunResultCode = status.latestRunResultCode ?? null;
  let dispatchState: DispatchState;
  if (backendDispatch === "EXECUTED") {
    dispatchState = "assigned";
  } else if (backendDispatch === "SUGGESTED") {
    dispatchState = "ready";
  } else if (latestRunResultCode === "EVIDENCE_UNAVAILABLE") {
    dispatchState = "evidence_unavailable";
  } else if (status.latestRunStatus === "FAILED") {
    dispatchState = "failed";
  } else if (backendDispatch === "UNASSIGNED") {
    dispatchState = blockingGapCount > 0 ? "blocked_by_gap" : "not_started";
  } else {
    dispatchState = "not_started";
  }

  const latestSessionId = status.latestSessionId ?? null;
  let suggestions: AiDispatchCandidate[] = [];
  if (latestSessionId) {
    try {
      const detailRes = await backendHttp.get(
        aiEndpoints.dispatchSessionDetail(latestSessionId),
      );
      const detail = detailRes.data?.data ?? detailRes.data;
      const decisions: BackendDecision[] = Array.isArray(detail?.decisions)
        ? (detail.decisions as BackendDecision[])
        : [];
      suggestions = decisions.map(mapBackendDecision);
    } catch {
      // Trạng thái load vẫn dùng được khi session detail lỗi hoặc đã bị xoá.
    }
  }

  return {
    loadId,
    dispatchState,
    blockingGapCount,
    capabilities: status.capabilities ?? {},
    suggestions,
    latestSessionId,
    latestDecisionId: status.latestDecisionId ?? null,
    latestRunId: status.latestRunId ?? null,
    latestRunStatus: status.latestRunStatus ?? null,
    latestRunResultCode,
    latestRunSummary: status.latestRunSummary ?? null,
    latestRunAt: status.latestRunAt ?? null,
    suggestedTruckId: status.suggestedTruckId ?? null,
    suggestedTruckNumber: status.suggestedTruckNumber ?? null,
  };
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

export async function approveAiDispatchSuggestion(
  _loadId: string,
  suggestionId: string,
) {
  try {
    const res = await backendHttp.post(
      aiEndpoints.approveDecision(suggestionId),
      {},
    );
    return res.data?.data ?? res.data;
  } catch (err: unknown) {
    const axiosErr = transportError(err) as { response?: { status?: number; data?: unknown } };
    if (axiosErr?.response?.status === 409) {
      throw axiosErr.response.data;
    }
    throw err;
  }
}

export async function rejectAiDispatchSuggestion(
  _loadId: string,
  suggestionId: string,
  payload: RejectDispatchPayload,
) {
  const res = await backendHttp.post(
    aiEndpoints.rejectDecision(suggestionId),
    payload,
  );
  return res.data?.data ?? res.data;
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

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null;

const mapAiGap = (raw: Record<string, unknown>): AiGap => ({
  id: String(raw.id ?? ""),
  loadId: String(raw.loadId ?? ""),
  ruleCode: String(raw.ruleCode ?? ""),
  fieldName: readString(raw.fieldName),
  severity: String(raw.severity ?? "").toUpperCase(),
  status: String(raw.status ?? "").toUpperCase(),
  question: readString(raw.questionNatural) ?? readString(raw.questionTemplate) ?? "",
  proposedValue: readString(raw.proposedValue),
  askCount: Number(raw.askCount ?? 0) || 0,
  maxAsks: Number(raw.maxAsks ?? 0) || 0,
  createdAt: readString(raw.createdAt),
});

/**
 * Danh sách gap dữ liệu của một Load.
 *
 * Endpoint này phân trang 1-based (khác các API AI khác). Mỗi Load có tối đa
 * một gap cho mỗi luật của GapRuleEngine (12 luật), nên một trang 50 là đủ.
 */
export async function fetchLoadAiGaps(loadId: string, signal?: AbortSignal): Promise<AiGapSummary> {
  const res = await backendHttp.get(aiEndpoints.gaps, {
    params: { loadId, page: 1, pageSize: 50 },
    ...(signal ? { signal } : {}),
  });
  const data = (res.data?.data ?? res.data ?? {}) as Record<string, unknown>;
  const rows = Array.isArray(data.gaps) ? (data.gaps as Array<Record<string, unknown>>) : [];
  const loadNumber = Number(data.loadNumber);
  return {
    loadId: String(data.loadId ?? loadId),
    loadNumber: Number.isFinite(loadNumber) && data.loadNumber !== null ? loadNumber : null,
    hasBlockingGaps: Boolean(data.hasBlockingGaps),
    blockingCount: Number(data.blockingCount ?? 0) || 0,
    warningCount: Number(data.warningCount ?? 0) || 0,
    gaps: rows.map(mapAiGap),
  };
}

/** Yêu cầu backend chạy lại GapRuleEngine ngay, không chờ debounce (~30 giây). */
export async function checkLoadAiGaps(loadIds: string[]): Promise<AiGapCheckResult> {
  const res = await backendHttp.post(aiEndpoints.gapsCheck, { loadIds });
  const data = (res.data?.data ?? res.data ?? {}) as Record<string, unknown>;
  return {
    analyzedLoadCount: Number(data.analyzedLoadCount ?? 0) || 0,
    totalGapsFound: Number(data.totalGapsFound ?? 0) || 0,
    newGapsCount: Number(data.newGapsCount ?? 0) || 0,
    autoResolvedCount: Number(data.autoResolvedCount ?? 0) || 0,
  };
}

/** Bỏ qua gap. Backend từ chối gap BLOCKING bằng 400 GAP_CANNOT_DISMISS_BLOCKING. */
export async function dismissAiGap(gapId: string, reason: string): Promise<AiGap> {
  const res = await backendHttp.post(aiEndpoints.dismissGap(gapId), { reason });
  return mapAiGap((res.data?.data ?? res.data ?? {}) as Record<string, unknown>);
}

/**
 * Trả lời gap. Backend chỉ đóng gap khi Load đã thoả luật; nếu chưa, trả
 * 409 GAP_STILL_VIOLATED (params: ruleCode, fieldName).
 */
export async function answerAiGap(gapId: string, payload: AiGapAnswerPayload): Promise<AiGap> {
  const res = await backendHttp.post(aiEndpoints.answerGap(gapId), {
    value: payload.value?.trim() || null,
    confirmProposed: payload.confirmProposed,
    notes: payload.notes?.trim() || null,
  });
  return mapAiGap((res.data?.data ?? res.data ?? {}) as Record<string, unknown>);
}
