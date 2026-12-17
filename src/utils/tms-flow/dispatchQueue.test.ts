import { describe, expect, it } from "vitest";
import { isValidDispatchFilter, parseDispatchFilter } from "@/utils/tms-flow/dispatchQueue";

describe("dispatch queue filter", () => {
  it("accepts every known filter", () => {
    expect(parseDispatchFilter("at-risk")).toBe("at-risk");
    expect(parseDispatchFilter("approvals")).toBe("approvals");
    expect(isValidDispatchFilter("in-transit")).toBe(true);
  });

  it("falls back to all for a missing or unknown filter", () => {
    expect(parseDispatchFilter(null)).toBe("all");
    expect(parseDispatchFilter("")).toBe("all");
    expect(parseDispatchFilter("bogus")).toBe("all");
    expect(isValidDispatchFilter("bogus")).toBe(false);
  });
});
