import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SuggestionTechnicalDetails } from "@/components/tms-flow/SuggestionTechnicalDetails";
import {
  describeSuggestionMetrics,
  formatSuggestionConfidence,
  formatSuggestionScore,
} from "@/utils/tms-flow/presentation";

describe("SuggestionTechnicalDetails", () => {
  it("shows each metric as a labelled value instead of raw JSON", () => {
    render(
      <SuggestionTechnicalDetails
        suggestion={{
          rank: 1,
          score: 72.456,
          confidence: "HIGH",
          metrics: { deadheadMiles: 10, onTimeProbability: 0.93, hosRemainingHours: 6.25 },
        }}
      />,
    );
    fireEvent.click(screen.getByText("Xem chi tiết kỹ thuật"));

    const details = screen.getByTestId("suggestion-technical-details");
    expect(details.querySelector("pre")).toBeNull();
    expect(details.textContent).not.toContain("{");
    expect(details.textContent).not.toContain("deadheadMiles");
    expect(screen.getByText("72,46")).toBeInTheDocument();
    expect(screen.getByText("Cao")).toBeInTheDocument();
    expect(screen.getByText("Quãng đường rỗng")).toBeInTheDocument();
    expect(screen.getByText("93%")).toBeInTheDocument();
    expect(screen.getByText("6,3 giờ")).toBeInTheDocument();
  });

  it("says not available when the suggestion has no metrics", () => {
    render(<SuggestionTechnicalDetails suggestion={{ rank: null, score: null, confidence: null }} />);
    fireEvent.click(screen.getByText("Xem chi tiết kỹ thuật"));
    expect(screen.getAllByText("Chưa có")).toHaveLength(4);
  });
});

describe("suggestion formatting helpers", () => {
  it("builds the summary sentences used by bulk approval from the same items", () => {
    expect(describeSuggestionMetrics({ onTimeProbability: 0.5, hosRemainingHours: 3 })).toEqual([
      "Đúng khung giờ 50%",
      "Giờ lái còn lại 3,0 giờ",
    ]);
  });

  it("formats score and confidence for people, not as codes", () => {
    expect(formatSuggestionScore("81.5")).toBe("81,5");
    expect(formatSuggestionScore(null)).toBeNull();
    expect(formatSuggestionConfidence("medium")).toBe("Trung bình");
    expect(formatSuggestionConfidence(0.8)).toBe("80%");
    expect(formatSuggestionConfidence("0.55")).toBe("55%");
  });
});
