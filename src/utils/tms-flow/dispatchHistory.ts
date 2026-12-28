/** Suy ra kết quả của một lần xếp xe từ trạng thái các đề xuất trong lần đó. */
import type { StatusTone } from "@/types/status.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { isStatus } from "@/utils/status/statusMatch";

export type DispatchOutcome = "approved" | "pending" | "rejected" | "failed" | "superseded" | "none";

export const DISPATCH_OUTCOME_TONES: Record<DispatchOutcome, StatusTone> = {
  approved: "success",
  pending: "suggestion",
  rejected: "neutral",
  failed: "warning",
  superseded: "neutral",
  none: "warning",
};

/** Thứ tự ưu tiên: một lần xếp có một đề xuất đã duyệt thì cả lần đó là đã duyệt. */
const OUTCOMES: readonly (readonly [DispatchOutcome, string])[] = [
  ["approved", "Executed"],
  ["pending", "Suggested"],
  ["failed", "Failed"],
  ["rejected", "Rejected"],
  ["superseded", "Superseded"],
];

export const decisionOutcome = ({ status }: TmsAiSuggestion): DispatchOutcome =>
  OUTCOMES.find(([, value]) => isStatus(status, value))?.[0] ?? "none";

const byRank = (left: TmsAiSuggestion, right: TmsAiSuggestion) => (left.rank ?? 99) - (right.rank ?? 99);

export const mainDecision = (decisions: readonly TmsAiSuggestion[]): TmsAiSuggestion | undefined => {
  const ranked = [...decisions].sort(byRank);
  for (const [outcome] of OUTCOMES) {
    const match = ranked.find((decision) => decisionOutcome(decision) === outcome);
    if (match) return match;
  }
  return ranked[0];
};
