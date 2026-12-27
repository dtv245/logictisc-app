import { describe, expect, it } from "vitest";

import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { decisionOutcome, mainDecision } from "@/utils/tms-flow/dispatchHistory";

const decision = (decisionId: string, status: string, rank: number) => ({ decisionId, status, rank }) as TmsAiSuggestion;

describe("mainDecision", () => {
  it("shows the approved truck even when it was not ranked first", () => {
    expect(mainDecision([decision("a", "Superseded", 1), decision("b", "Executed", 2)])?.decisionId).toBe("b");
  });

  it("otherwise prefers a pending one, then the best rank", () => {
    expect(mainDecision([decision("a", "Rejected", 1), decision("b", "Suggested", 3), decision("c", "Suggested", 2)])?.decisionId).toBe("c");
    expect(mainDecision([decision("b", "Rejected", 2), decision("a", "Rejected", 1)])?.decisionId).toBe("a");
  });

  it("has nothing to show for a run without decisions", () => {
    expect(mainDecision([])).toBeUndefined();
  });
});

describe("decisionOutcome", () => {
  it.each([
    ["Executed", "approved"], ["Suggested", "pending"], ["Rejected", "rejected"], ["Failed", "failed"], ["Superseded", "superseded"], ["Whatever", "none"],
  ])("reads %s as %s", (status, outcome) => {
    expect(decisionOutcome(decision("a", status, 1))).toBe(outcome);
  });
});
