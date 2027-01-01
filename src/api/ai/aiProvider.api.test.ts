import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  checkAiProvider,
  fetchAiProviderSettings,
  removeAiProviderKey,
  saveAiProvider,
} from "@/api/ai/aiProvider.api";

const http = vi.hoisted(() => ({ delete: vi.fn(), get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock("@/api/backendRequest", () => ({ backendHttp: http }));

const raw = {
  canStoreKeys: true,
  choice: "Gemini",
  providers: [
    { defaultModel: "openai/gpt-oss-20b", keyLast4: null, model: null, provider: "Groq", updatedAt: null },
    { defaultModel: "gemini-3.5-flash-lite", keyLast4: "9xQ2", model: "gemini-3.8-flash", provider: "Gemini" },
  ],
  server: { model: null, provider: "None" },
};

describe("aiProvider.api", () => {
  beforeEach(() => {
    for (const method of Object.values(http)) method.mockReset().mockResolvedValue({ data: { data: raw } });
  });

  it("đọc lựa chọn, và máy chủ không cài dịch vụ nào thì để trống", async () => {
    const settings = await fetchAiProviderSettings();

    expect(http.get).toHaveBeenCalledWith("/api/ai/provider", {});
    expect(settings.choice).toBe("Gemini");
    expect(settings.server).toBeUndefined();
    expect(settings.providers).toEqual([
      { defaultModel: "openai/gpt-oss-20b", keyLast4: undefined, model: undefined, name: "Groq" },
      { defaultModel: "gemini-3.5-flash-lite", keyLast4: "9xQ2", model: "gemini-3.8-flash", name: "Gemini" },
    ]);
  });

  it("máy chủ có dịch vụ riêng thì giữ tên và mô hình", async () => {
    http.get.mockResolvedValue({ data: { data: { ...raw, server: { model: "llama", provider: "Groq" } } } });
    expect((await fetchAiProviderSettings()).server).toEqual({ model: "llama", name: "Groq" });
  });

  it("bỏ khoảng trắng thừa, và không gửi ô để trống để máy chủ giữ khóa đã lưu", async () => {
    await saveAiProvider({ apiKey: "  khoa-gia-de-kiem-thu-0001 ", choice: "Gemini", model: " " });
    expect(http.put).toHaveBeenCalledWith("/api/ai/provider", {
      apiKey: "khoa-gia-de-kiem-thu-0001", choice: "Gemini", model: undefined,
    });
  });

  it("kiểm tra khóa với thời gian chờ dài hơn máy chủ", async () => {
    http.post.mockResolvedValue({ data: { data: { models: ["gemini-3.8-flash"], status: "OK" } } });
    await expect(checkAiProvider({ name: "Gemini" })).resolves.toEqual({ models: ["gemini-3.8-flash"], status: "OK" });
    expect(http.post).toHaveBeenCalledWith(
      "/api/ai/provider/test", { apiKey: undefined, model: undefined, provider: "Gemini" }, { timeout: 20_000 },
    );
  });

  it("kết quả lạ không bao giờ được coi là dùng được", async () => {
    http.post.mockResolvedValue({ data: { data: { models: [], status: "SOMETHING_NEW" } } });
    expect((await checkAiProvider({ name: "Groq" })).status).toBe("REQUEST_REJECTED");
  });

  it("xóa khóa đúng dịch vụ", async () => {
    await removeAiProviderKey("Gemini");
    expect(http.delete).toHaveBeenCalledWith("/api/ai/provider/keys/Gemini");
  });
});
