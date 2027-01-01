import { describe, expect, it } from "vitest";

import type { AiRun } from "@/types/ai/aiSettings.types";
import { aiRunOutcome, aiRunSent, gapCounts } from "@/utils/ai/aiRunLog";

const run = (values: Partial<AiRun>): AiRun => ({
  createdAt: "", id: "1", inputTokens: 0, latencyMs: 0, outputTokens: 0,
  source: "", status: "SUCCESS", type: "DISPATCH_OPTIMIZATION", ...values,
});

describe("aiRunLog", () => {
  it.each([
    ["AI xếp lại", { source: "groq_llm_evidence_rerank_v1" }, "success", "figures"],
    ["Gemini xếp lại", { source: "gemini_llm_evidence_rerank_v1" }, "success", "figures"],
    ["xếp theo công thức", { source: "deterministic_evidence_v1" }, "formula", "unknown"],
    ["không đủ dữ liệu", { source: "evidence_unavailable", status: "FALLBACK" }, "noEvidence", "nothing"],
    ["kiểm tra đơn", { source: "gap_rules_v1", type: "GAP_EVALUATION" }, "success", "nothing"],
    ["lỗi", { status: "FAILED" }, "failed", "unknown"],
  ])("%s", (_name, values, outcome, sent) => {
    expect(aiRunOutcome(run(values))).toBe(outcome);
    expect(aiRunSent(run(values))).toBe(sent);
  });

  it("đọc ba con số của lần kiểm tra đơn, câu dạng khác thì bỏ qua", () => {
    expect(gapCounts("Violations: 3, New: 1, Resolved: 2")).toEqual({ added: 1, found: 3, resolved: 2 });
    expect(gapCounts("Đã xếp lại 4 xe")).toBeUndefined();
    expect(gapCounts(undefined)).toBeUndefined();
  });
});
