/** Chọn dịch vụ AI cho công ty và lưu khóa API của dịch vụ đó. Chỉ ADMIN gọi được. */
import { backendHttp } from "@/api/backendRequest";
import {
  AI_PROVIDER_CHECK_STATUSES,
  type AiProviderCheck,
  type AiProviderInput,
  type AiProviderName,
  type AiProviderSettings,
} from "@/types/ai/aiProvider.types";

const ENDPOINT = "/api/ai/provider";
/** Máy chủ chờ dịch vụ AI tối đa 15 giây (`app.ai.timeout-seconds`), nên app phải chờ lâu hơn một chút. */
const CHECK_TIMEOUT_MS = 20_000;

interface RawSettings {
  canStoreKeys: boolean;
  choice: AiProviderSettings["choice"];
  providers: { defaultModel: string; keyLast4?: string | null; model?: string | null; provider: AiProviderName }[];
  server: { model?: string | null; provider: string };
}

const toSettings = ({ canStoreKeys, choice, providers, server }: RawSettings): AiProviderSettings => ({
  canStoreKeys,
  choice,
  providers: providers.map(({ defaultModel, keyLast4, model, provider }) => ({
    defaultModel,
    keyLast4: keyLast4 ?? undefined,
    model: model ?? undefined,
    name: provider,
  })),
  ...(server.provider === "None" ? {} : { server: { model: server.model ?? "", name: server.provider } }),
});

const body = ({ apiKey, model }: Pick<AiProviderInput, "apiKey" | "model">) => ({
  apiKey: apiKey?.trim() || undefined,
  model: model?.trim() || undefined,
});

export async function fetchAiProviderSettings(signal?: AbortSignal): Promise<AiProviderSettings> {
  const res = await backendHttp.get(ENDPOINT, signal ? { signal } : {});
  return toSettings(res.data?.data ?? res.data);
}

export async function saveAiProvider(input: AiProviderInput): Promise<AiProviderSettings> {
  const res = await backendHttp.put(ENDPOINT, { choice: input.choice, ...body(input) });
  return toSettings(res.data?.data ?? res.data);
}

export async function removeAiProviderKey(name: AiProviderName): Promise<AiProviderSettings> {
  const res = await backendHttp.delete(`${ENDPOINT}/keys/${name}`);
  return toSettings(res.data?.data ?? res.data);
}

/** Hỏi dịch vụ xem khóa có dùng được không; không tốn token và không lưu gì. */
export async function checkAiProvider(
  { name, ...input }: Pick<AiProviderInput, "apiKey" | "model"> & { name: AiProviderName },
): Promise<AiProviderCheck> {
  const res = await backendHttp.post(
    `${ENDPOINT}/test`,
    { provider: name, ...body(input) },
    { timeout: CHECK_TIMEOUT_MS },
  );
  const { models, status } = res.data?.data ?? res.data;
  return { models, status: AI_PROVIDER_CHECK_STATUSES.find((known) => known === status) ?? "REQUEST_REJECTED" };
}
