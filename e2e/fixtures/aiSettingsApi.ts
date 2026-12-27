/** API mẫu của màn Cài đặt AI, theo dạng backend đang trả. */
import { at, paged, uuid, type AppApi, type AppRequest } from "./appApi";

const load = { customerName: "Vinamilk Mega Factory", id: uuid(501), number: 48291 };
const dispatchRun = {
  errorMessage: null, inputTokens: 0, latencyMs: 140, loadId: load.id, modelName: null, outputTokens: 0, runType: "DISPATCH_OPTIMIZATION", status: "SUCCESS",
};
const runs = [
  { ...dispatchRun, createdAt: at(-0.2), id: uuid(601), inputTokens: 1840, latencyMs: 2350, modelName: "llama-3.3-70b-versatile", outputTokens: 312, promptVersion: "groq_llm_evidence_rerank_v1", resultSummary: "Xe 51C-290.45 ở gần điểm lấy nhất và còn đủ giờ lái." },
  { ...dispatchRun, createdAt: at(-0.4), id: uuid(602), modelName: "rules-engine-v1", promptVersion: "gap_rules_v1", resultSummary: "Violations: 2, New: 1, Resolved: 0", runType: "GAP_EVALUATION" },
  { ...dispatchRun, createdAt: at(-20), id: uuid(603), promptVersion: "deterministic_evidence_v1", resultSummary: "Groq chưa thể xếp hạng lại; giữ thứ tự theo công thức." },
  { ...dispatchRun, createdAt: at(-22), id: uuid(604), promptVersion: "evidence_unavailable", resultSummary: "Không có xe nào đủ dữ liệu vị trí và giờ lái.", status: "FALLBACK" },
];

export const aiSettingsApi = ({ provider = "Groq" }: { provider?: "Groq" | "None" } = {}): AppApi => ({
  "GET /api/ai/config": { autonomousEnabled: false, dispatchEnabled: true, gapEnabled: true, llmProvider: provider },
  "GET /api/ai/features": {
    activeModel: provider === "None" ? "" : "llama-3.3-70b-versatile", autonomousModeLocked: true, cooldownMinutes: 10,
    dispatchOptimization: true, dryRun: false, gapDetection: true, llmProvider: provider, maxAsks: 5, maxTokens: 4096,
  },
  "GET /api/ai/runs": ({ query }: AppRequest) => {
    const items = runs.filter(({ runType, status }) =>
      (!query.status || query.status === status) && (!query.type || query.type === runType));
    return paged(items);
  },
  "GET /api/loads": paged([load]),
  "GET /api/loads/:id": load,
});
