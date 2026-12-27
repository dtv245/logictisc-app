import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/lib/apiClient", () => ({
  getLogisticsApiClient: () => ({ instance: axiosMock }),
}));

import { fetchAiDispatchSession, fetchAiDispatchSessions, fetchAiRuns, fetchAiSettings } from "@/api/ai/ai.api";

const envelope = (data: unknown) => ({ data: { data } });

describe("AI API adapters", () => {
  beforeEach(() => {
    axiosMock.get.mockReset();
    axiosMock.post.mockReset();
  });

  it("asks for a page of dispatch runs with the backend's zero-based page number", async () => {
    axiosMock.get.mockResolvedValueOnce(envelope({ items: [{ id: "session-1", number: 7 }], totalItems: 11 }));

    const page = await fetchAiDispatchSessions(2, 10);

    expect(page).toMatchObject({ items: [{ id: "session-1", number: 7 }], totalItems: 11 });
    expect(axiosMock.get).toHaveBeenCalledWith(
      "/api/ai/dispatch/sessions",
      expect.objectContaining({ params: { page: 1, size: 10 } }),
    );
  });

  it("keeps missing, null, and actual zero decision scores and ranks apart", async () => {
    axiosMock.get.mockResolvedValueOnce(envelope({
      id: "session-1",
      decisions: [
        { decisionId: "null-score", rank: null, score: null },
        { decisionId: "missing-score" },
        { decisionId: "zero-score", rank: 0, score: 0 },
      ],
    }));

    const { decisions } = await fetchAiDispatchSession("session-1");

    expect(decisions[0].score).toBeNull();
    expect(decisions[0].rank).toBeNull();
    expect(decisions[1].score).toBeUndefined();
    expect(decisions[1].rank).toBeUndefined();
    expect(decisions[2].score).toBe(0);
    expect(decisions[2].rank).toBe(0);
  });

  it("reads a run that produced no decision as an empty list", async () => {
    axiosMock.get.mockResolvedValueOnce(envelope({ id: "session-1", summary: "Chưa đủ dữ liệu" }));

    await expect(fetchAiDispatchSession("session-1")).resolves.toMatchObject({ decisions: [], summary: "Chưa đủ dữ liệu" });
  });

  const features = {
    activeModel: "", autonomousModeLocked: true, cooldownMinutes: 10, dispatchOptimization: true,
    gapDetection: false, llmProvider: "None", maxAsks: 5, maxTokens: 4096,
  };

  it("gộp cài đặt của công ty với mặc định của máy chủ, chưa nối dịch vụ AI thì không có tên dịch vụ", async () => {
    axiosMock.get.mockImplementation(async (path: string) =>
      envelope(path === "/api/ai/config" ? { dispatchEnabled: true, gapEnabled: true } : features));

    const settings = await fetchAiSettings();

    expect(settings).toEqual({
      cooldownMinutes: 10, defaults: { dispatchEnabled: true, gapEnabled: true }, dispatchEnabled: true,
      gapEnabled: false, isAutonomousLocked: true, maxAsks: 5, maxTokens: 4096,
    });
  });

  it("đọc cài đặt AI lỗi thì ném lỗi ra, không coi như đang tắt", async () => {
    axiosMock.get.mockRejectedValue(new Error("mất mạng"));

    await expect(fetchAiSettings()).rejects.toThrow("mất mạng");
  });

  it("đọc nhật ký AI theo bộ lọc, đổi số trang sang cách đếm từ 0 của backend", async () => {
    axiosMock.get.mockResolvedValueOnce(envelope({
      items: [{
        createdAt: "2026-12-27T02:00:00Z", id: "run-1", inputTokens: 1800, latencyMs: 2400, loadId: null,
        modelName: "llama", outputTokens: 320, promptVersion: "groq_llm_evidence_rerank_v1",
        resultSummary: "ok", runType: "DISPATCH_OPTIMIZATION", status: "SUCCESS",
      }],
      totalItems: 21,
    }));

    const runs = await fetchAiRuns({ page: 2, size: 20, status: "SUCCESS" });

    expect(axiosMock.get).toHaveBeenCalledWith("/api/ai/runs", expect.objectContaining({ params: { page: 1, size: 20, status: "SUCCESS", type: undefined } }));
    expect(runs.totalItems).toBe(21);
    expect(runs.items[0]).toMatchObject({ id: "run-1", loadId: undefined, source: "groq_llm_evidence_rerank_v1", type: "DISPATCH_OPTIMIZATION" });
  });
});
