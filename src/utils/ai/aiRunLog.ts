/** Đọc một dòng nhật ký AI: kết quả ra sao, có gửi gì ra ngoài không. */
import type { AiRun, AiRunType } from "@/types/ai/aiSettings.types";
import type { StatusTone } from "@/types/status.types";

export const AI_RUN_TYPES: readonly AiRunType[] = ["DISPATCH_OPTIMIZATION", "GAP_EVALUATION"];
export const AI_RUN_STATUSES = ["SUCCESS", "FALLBACK"] as const;

export type AiRunOutcome = "failed" | "formula" | "noEvidence" | "success";
export const AI_RUN_OUTCOME_TONES: Readonly<Record<AiRunOutcome, StatusTone>> = {
  failed: "error",
  formula: "warning",
  noEvidence: "urgent",
  success: "success",
};

/** Backend ghi tên dịch vụ ở đầu, ví dụ `groq_llm_evidence_rerank_v1`. */
const usedProvider = ({ source }: AiRun) => /^(?:groq|gemini)_/u.test(source);

export const aiRunOutcome = (run: AiRun): AiRunOutcome => {
  if (run.status === "FALLBACK") return "noEvidence";
  if (run.status !== "SUCCESS") return "failed";
  return run.type === "DISPATCH_OPTIMIZATION" && !usedProvider(run) ? "formula" : "success";
};

/** Kiểm tra đơn và lần không có xe nào đạt thì backend không gọi dịch vụ ngoài. */
export const aiRunSent = (run: AiRun): "figures" | "nothing" | "unknown" => {
  if (usedProvider(run)) return "figures";
  if (run.type === "GAP_EVALUATION" || run.status === "FALLBACK") return "nothing";
  // Xếp theo công thức: có thể vì chưa cài dịch vụ, cũng có thể đã gửi mà dịch vụ lỗi. Backend chưa ghi lại.
  return "unknown";
};

/** Lần kiểm tra đơn ghi kết quả bằng tiếng Anh với ba con số; câu dạng khác thì để nguyên. */
export const gapCounts = (summary: string | undefined) => {
  const match = /^Violations: (\d+), New: (\d+), Resolved: (\d+)$/u.exec(summary ?? "");
  return match ? { added: Number(match[2]), found: Number(match[1]), resolved: Number(match[3]) } : undefined;
};
