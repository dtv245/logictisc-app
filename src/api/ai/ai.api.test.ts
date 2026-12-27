import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/lib/apiClient", () => ({
  getLogisticsApiClient: () => ({ instance: axiosMock }),
}));

import { fetchAiDispatchSession, fetchAiDispatchSessions } from "@/api/ai/ai.api";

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
});
