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

  it("does not report a disabled query as loading (TanStack v4 keeps isLoading true)", () => {
    const state = toWidgetState({ isLoading: true, isInitialLoading: false, isFetching: false, error: null, refetch: vi.fn() });
    expect(state.isLoading).toBe(false);
  });

  it("reports loading while the permission check is pending and forbidden once it is denied", () => {
    const disabled = { isLoading: true, isInitialLoading: false, isFetching: false, error: null, refetch: vi.fn() };

    const pending = toWidgetState(disabled, { pending: true, allowed: false });
    expect(pending).toMatchObject({ isLoading: true, isForbidden: false });

    const denied = toWidgetState(disabled, { pending: false, allowed: false });
    expect(denied).toMatchObject({ isLoading: false, isForbidden: true, error: null });

    const fetching = toWidgetState({ ...disabled, isInitialLoading: true, isFetching: true }, { pending: false, allowed: true });
    expect(fetching).toMatchObject({ isLoading: true, isForbidden: false });
  });
});

