import { describe, expect, it, vi } from "vitest";

import { toWidgetState } from "@/hooks/dashboard/useReportQuery";

describe("toWidgetState", () => {
  it("passes data through and reports no error", () => {
    const refetch = vi.fn();
    const state = toWidgetState({ data: { data: { total: 3 } }, isLoading: false, isFetching: true, error: null, refetch });
    expect(state).toEqual({ data: { total: 3 }, isLoading: false, isFetching: true, error: null, isForbidden: false, refetch });
  });

  it("marks a 403 as forbidden instead of an empty widget", () => {
    const state = toWidgetState({
      data: undefined,
      isLoading: false,
      isFetching: false,
      error: { statusCode: 403, message: "Forbidden" },
      refetch: vi.fn(),
    });
    expect(state.isForbidden).toBe(true);
    expect(state.data).toBeUndefined();
  });
});
