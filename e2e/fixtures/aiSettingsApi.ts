/** API mẫu của màn Cài đặt AI, theo dạng backend đang trả. */
import { at, failure, paged, uuid, type AppApi, type AppRequest } from "./appApi";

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

const features = (provider: string, model: string) => ({
  activeModel: model, autonomousModeLocked: true, cooldownMinutes: 10, dispatchOptimization: true, dryRun: false,
  gapDetection: true, llmProvider: provider, maxAsks: 5, maxTokens: 4096,
});

interface SavedProvider { defaultModel: string; keyLast4: string | null; model: string | null; provider: string }

/** Chọn dịch vụ AI như backend: khóa chỉ nhận vào, chỉ trả lại bốn ký tự cuối; khóa chứa "sai" thì bị từ chối. */
export const aiProviderApi = ({ canStoreKeys = true }: { canStoreKeys?: boolean } = {}): AppApi => {
  let choice = "Server";
  let providers: SavedProvider[] = [
    { defaultModel: "openai/gpt-oss-20b", keyLast4: null, model: null, provider: "Groq" },
    { defaultModel: "gemini-3.5-flash-lite", keyLast4: null, model: null, provider: "Gemini" },
  ];
  let isRejected = false;
  const view = () => ({ canStoreKeys, choice, providers, server: { model: "openai/gpt-oss-20b", provider: "Groq" } });
  const change = (name: unknown, values: Partial<SavedProvider>) => {
    providers = providers.map((row) => (row.provider === name ? { ...row, ...values } : row));
  };
  return {
    "DELETE /api/ai/provider/keys/:name": ({ params }: AppRequest) => {
      change(params.name, { keyLast4: null, model: null });
      if (choice === params.name) choice = "Server";
      return view();
    },
    "GET /api/ai/features": () => {
      if (choice === "None") return features("None", "");
      const own = providers.find(({ provider }) => provider === choice);
      return own ? features(own.provider, own.model ?? own.defaultModel) : features("Groq", "openai/gpt-oss-20b");
    },
    "GET /api/ai/provider": view,
    "POST /api/ai/provider/test": ({ body }: AppRequest) => {
      if (typeof body.apiKey === "string") isRejected = body.apiKey.includes("sai");
      return isRejected
        ? { models: [], status: "KEY_REJECTED" }
        : { models: ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"], status: "OK" };
    },
    "PUT /api/ai/provider": ({ body }: AppRequest) => {
      choice = String(body.choice);
      change(choice, {
        model: typeof body.model === "string" ? body.model : null,
        ...(typeof body.apiKey === "string" ? { keyLast4: body.apiKey.slice(-4) } : {}),
      });
      return view();
    },
  };
};

export const aiSettingsApi = ({ provider = "Groq" }: { provider?: "Groq" | "None" } = {}): AppApi => ({
  "GET /api/ai/config": { autonomousEnabled: false, dispatchEnabled: true, gapEnabled: true, llmProvider: provider },
  // Máy chủ bản cũ, chưa cho chọn dịch vụ; `aiProviderApi` thay phần này.
  "GET /api/ai/provider": () => failure(404, "NOT_FOUND"),
  "GET /api/ai/features": features(provider, provider === "None" ? "" : "llama-3.3-70b-versatile"),
  "GET /api/ai/runs": ({ query }: AppRequest) => {
    const items = runs.filter(({ runType, status }) =>
      (!query.status || query.status === status) && (!query.type || query.type === runType));
    return paged(items);
  },
  "GET /api/loads": paged([load]),
  "GET /api/loads/:id": load,
});
