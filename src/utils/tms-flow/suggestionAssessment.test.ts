import { describe, expect, it } from "vitest";

import {
  formatSuggestionReasoningLine,
  summarizeSuggestionReasoning,
} from "@/utils/tms-flow/suggestionAssessment";

describe("suggestion assessment display", () => {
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
