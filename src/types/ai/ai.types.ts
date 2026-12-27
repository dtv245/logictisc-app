// TEMP: API types v0 contract for AI features. Replace with generated types when OpenAPI is ready.

import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";

export interface AiFeatures {
  enabled: boolean;
  dryRun: boolean;
  dispatchOptimization?: boolean;
  dispatchEnabled?: boolean;
  autonomousModeLocked?: boolean;
  llmProvider?: string;
  activeModel?: string;
  maxTokens?: number;
}

export type DispatchState =
  | "not_started"
  | "pending"
  | "blocked_by_gap"
  | "ready"
  | "assigned"
  | "evidence_unavailable"
  | "expired"
  | "failed"
  | "disabled";

export interface LoadAiOverviewItem {
  loadId: string;
  /** Số thông tin thiếu đang chặn xếp xe. */
  blockingGapsCount: number;
  dispatchState: DispatchState;
  dispatchStatus?: string;
  latestRunStatus?: string | null;
  latestRunResultCode?: string | null;
  latestRunSummary?: string | null;
}

export interface AiDispatchRunResult {
  sessionId?: string | null;
  status?: string;
  runStatus?: string;
  resultCode?: string | null;
  summary?: string | null;
  suggestions?: TmsAiSuggestion[];
}

/** Một lần xếp xe trong danh sách; backend chưa trả đơn nào, phải đọc chi tiết. */
export interface AiDispatchSession {
  id: string;
  number: number;
  startedAt: string | null;
  instructions?: string | null;
  summary?: string | null;
}

export interface AiDispatchSessionDetail extends AiDispatchSession {
  decisions: TmsAiSuggestion[];
}

export interface AiRun {
  id: string;
  loadId?: string | null;
  type: string;
  status: string;
  model: string;
  promptVersion: string;
  tokens?: number | null; // Bảo mật: chỉ trả về/hiển thị khi có quyền canViewRuns
  cost?: number | null;   // Bảo mật: chỉ trả về/hiển thị khi có quyền canViewRuns
  latencyMs: number;
  error?: string | null;
  createdAt: string;
}

export interface AiRunPage {
  items: AiRun[];
  totalItems: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

/** Mức độ gap theo GapRuleEngine của backend: BLOCKING chặn điều phối, WARNING chỉ cảnh báo. */
export type AiGapSeverity = "BLOCKING" | "WARNING";

/** Vòng đời gap: OPEN → RESOLVED / DISMISSED; NEEDS_HUMAN khi AI đã hỏi đủ maxAsks lần. */
export type AiGapStatus = "OPEN" | "NEEDS_HUMAN" | "RESOLVED" | "DISMISSED";

/** Một gap dữ liệu của Load — map từ `AiGapView` (GET /api/ai/gaps). */
export interface AiGap {
  id: string;
  loadId: string;
  ruleCode: string;
  fieldName: string | null;
  severity: AiGapSeverity | string;
  status: AiGapStatus | string;
  question: string;
  proposedValue: string | null;
  askCount: number;
  maxAsks: number;
  createdAt: string | null;
}

export interface AiGapSummary {
  loadId: string;
  loadNumber: number | null;
  hasBlockingGaps: boolean;
  blockingCount: number;
  warningCount: number;
  gaps: AiGap[];
}

/** Kết quả POST /api/ai/gaps/check. */
export interface AiGapCheckResult {
  analyzedLoadCount: number;
  totalGapsFound: number;
  newGapsCount: number;
  autoResolvedCount: number;
}

export interface AiGapAnswerPayload {
  value?: string;
  confirmProposed: boolean;
  notes?: string;
}
