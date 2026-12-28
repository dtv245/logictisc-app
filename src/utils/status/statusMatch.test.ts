import { describe, expect, it } from "vitest";

import { isStatus, statusOptionKey } from "@/utils/status/statusMatch";

describe("isStatus", () => {
  it("matches regardless of case", () => {
    expect(isStatus("draft", "DRAFT")).toBe(true);
    expect(isStatus("Completed", "completed")).toBe(true);
  });

  it("is false for other values and non-strings", () => {
    expect(isStatus("PAID", "DRAFT")).toBe(false);
    expect(isStatus(undefined, "DRAFT")).toBe(false);
    expect(isStatus(null, "DRAFT")).toBe(false);
  });
});

describe("statusOptionKey", () => {
  it("builds the lower-case option key", () => {
    expect(statusOptionKey("IN_TRANSIT")).toBe("forms.options.in_transit");
  });
});
