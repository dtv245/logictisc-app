import { describe, expect, it } from "vitest";

import type { AiDispatchCandidate } from "@/types/ai/ai.types";
import { describeAiCandidate } from "@/utils/ai/aiCandidatePresentation";

const candidate = (overrides: Partial<AiDispatchCandidate> = {}): AiDispatchCandidate => ({
  id: "c1",
  truckId: "t1",
  truckNumber: "29C-123",
  driverId: "d1",
  driverName: "An",
  reasoning: "",
  status: "pending",
  ...overrides,
});

describe("describeAiCandidate", () => {
  it("reads the decision status case-insensitively", () => {
    expect(describeAiCandidate(candidate({ status: "Suggested" })).isPending).toBe(true);
    expect(describeAiCandidate(candidate({ status: "approved" })).isExecuted).toBe(true);
    expect(describeAiCandidate(candidate({ status: "Rejected" })).isRejected).toBe(true);
  });

  it("scales a 0–1 score to 0–100 and keeps an unscored candidate unscored", () => {
    expect(describeAiCandidate(candidate({ score: 0.874 })).displayScore).toBe(87);
    expect(describeAiCandidate(candidate({ score: 92 })).displayScore).toBe(92);
    expect(describeAiCandidate(candidate({ score: null })).displayScore).toBeNull();
  });

  it("falls back from truck number to plate and from text to numeric confidence", () => {
    const view = describeAiCandidate(candidate({ truckNumber: "", truckPlate: "51C-9", confidenceScore: 80 }));
    expect(view.truckNumber).toBe("51C-9");
    expect(view.confidenceDisplay).toBe("80%");
    expect(describeAiCandidate(candidate()).confidenceDisplay).toBe("Cần xác minh");
  });

  it("shows raw metrics without inventing a utility score", () => {
    const view = describeAiCandidate(candidate({
      metrics: { expectedMarginRatio: 0.18, onTimeProbability: 0.9, deadheadMiles: 12, hosRemainingHours: 6 },
    }));
    expect(view.utilities.map((row) => [row.key, row.score, row.display])).toEqual([
      ["margin", null, "Tỷ suất: 18%"],
      ["onTime", null, "Xác suất: 90%"],
      ["deadhead", null, "Chạy rỗng: 12 dặm"],
      ["hos", null, "Còn lại: 6h lái xe"],
    ]);
  });

  it("prefers backend utility scores and their display text", () => {
    const view = describeAiCandidate(candidate({
      utilities: {
        margin: { score: 70, displayValue: "Tốt" },
        onTime: { score: 95 },
        deadhead: { score: 40 },
        hos: { score: 88 },
      },
      metrics: { expectedMarginRatio: 0.1 },
    }));
    expect(view.utilities[0]).toMatchObject({ score: 70, display: "Tốt" });
    expect(view.utilities[1]).toMatchObject({ score: 95, display: undefined });
  });
});
