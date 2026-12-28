import { describe, expect, it } from "vitest";

import { type AsyncState, resolveAsyncState } from "@/utils/http/asyncStateModel";

describe("asyncStateModel", () => {
  it("returns loading status when isLoading is true", () => {
    const state: AsyncState<string[]> = resolveAsyncState({
      isLoading: true,
      data: ["item"],
      isEmpty: (d) => d.length === 0,
    });
    expect(state).toEqual({ status: "loading" });
  });

  it("returns error status when error is present", () => {
    const error = new Error("Failed");
    const state = resolveAsyncState({
      isLoading: false,
      error,
      isEmpty: () => false,
    });
    expect(state).toEqual({ status: "error", error });
  });

  it("returns empty status when data is undefined or matches isEmpty", () => {
    const emptyFromUndefined = resolveAsyncState<string[]>({
      isLoading: false,
      data: undefined,
      isEmpty: (d) => d.length === 0,
    });
    expect(emptyFromUndefined).toEqual({ status: "empty" });

    const emptyFromCheck = resolveAsyncState<string[]>({
      isLoading: false,
      data: [],
      isEmpty: (d) => d.length === 0,
    });
    expect(emptyFromCheck).toEqual({ status: "empty" });
  });

  it("returns populated status with data when valid data is provided", () => {
    const state = resolveAsyncState<string[]>({
      isLoading: false,
      data: ["hello"],
      isEmpty: (d) => d.length === 0,
    });
    expect(state).toEqual({ status: "populated", data: ["hello"] });
  });
});
