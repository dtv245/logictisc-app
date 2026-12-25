/** API câu hỏi bổ sung thông tin lô hàng (AI gap). */
import { backendHttp } from "@/api/backendRequest";
import type {
  AiGap,
  AiGapAnswerPayload,
  AiGapCheckResult,
  AiGapSummary,
} from "@/types/ai/ai.types";
import { aiEndpoints } from "@/api/ai/ai.api";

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
