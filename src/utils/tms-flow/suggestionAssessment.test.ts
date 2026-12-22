import { describe, expect, it } from "vitest";

import {
  assessSuggestionConfidence,
  assessSuggestionScore,
  formatSuggestionReasoningLine,
  summarizeSuggestionReasoning,
  SUGGESTION_SCORE_THRESHOLDS,
} from "@/utils/tms-flow/suggestionAssessment";

describe("suggestion assessment display", () => {
  it("uses the single provisional score thresholds and handles missing values", () => {
    expect(assessSuggestionScore(SUGGESTION_SCORE_THRESHOLDS.verySuitable)).toBe("verySuitable");
    expect(assessSuggestionScore(SUGGESTION_SCORE_THRESHOLDS.suitable)).toBe("suitable");
    expect(assessSuggestionScore(59)).toBe("consider");
    expect(assessSuggestionScore(null)).toBe("unknown");
    expect(assessSuggestionScore("n/a")).toBe("unknown");
  });

  it("maps confidence to plain-language levels and preserves unknown fallback", () => {
    expect(assessSuggestionConfidence("HIGH")).toBe("verySuitable");
    expect(assessSuggestionConfidence("medium")).toBe("suitable");
    expect(assessSuggestionConfidence("LOW")).toBe("consider");
    expect(assessSuggestionConfidence("UNVERIFIED")).toBe("unknown");
  });

  it("shows the backend ETA in Vietnam time and distances in km, without trailing separators", () => {
    expect(
      summarizeSuggestionReasoning(
        "ETA 2026-11-20T17:59:18Z; chạy rỗng 118.1 mi; tổng tuyến 181.0 mi; chi phí lương ước tính 120 USD theo policy P1.",
      ),
    ).toEqual(["ETA 00:59 · 21/11/2026", "chạy rỗng 190,1 km", "tổng tuyến 291,3 km"]);
  });

  it("leaves text without times or miles alone", () => {
    expect(formatSuggestionReasoningLine("Xe gần điểm lấy hàng;")).toBe("Xe gần điểm lấy hàng");
    expect(formatSuggestionReasoningLine("milestone ok")).toBe("milestone ok");
  });

  it("limits the reason summary to three sentences", () => {
    expect(summarizeSuggestionReasoning("Đúng tuyến. Xe gần. Tài xế rảnh. Có ghi chú thêm."))
      .toEqual(["Đúng tuyến.", "Xe gần.", "Tài xế rảnh."]);
  });
});
