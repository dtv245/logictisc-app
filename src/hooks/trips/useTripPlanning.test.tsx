import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ custom: vi.fn(), invalidate: vi.fn(), mutateAsync: vi.fn() }));

vi.mock("@refinedev/core", () => ({
  useCustom: vi.fn(),
  useCustomMutation: () => ({ mutateAsync: mocks.mutateAsync }),
  useDataProvider: () => () => ({ custom: mocks.custom }),
  useInvalidate: () => mocks.invalidate,
}));

import { useTripPlanningActions } from "@/hooks/trips/useTripPlanning";

const plan = { tripId: "t-1", tripVersion: 2, stops: [] };
const loadRefresh = { resource: "loads", invalidates: ["list", "detail"], id: "l-1" };

describe("useTripPlanningActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mutateAsync.mockResolvedValue({ data: plan });
    mocks.custom.mockResolvedValue({ data: plan });
  });

  it("tải lại đơn hàng sau khi gắn vào chuyến và sau khi gỡ khỏi chuyến", async () => {
    const { result } = renderHook(() => useTripPlanningActions());

    await act(() => result.current.attachLoad("t-1", { loadId: "l-1", expectedVersion: 1 }));
    expect(mocks.invalidate).toHaveBeenLastCalledWith(loadRefresh);

    mocks.invalidate.mockClear();
    await act(() => result.current.detachLoad("t-1", "l-1", 2));
    expect(mocks.invalidate).toHaveBeenLastCalledWith(loadRefresh);
  });

  it("không tải lại khi backend từ chối", async () => {
    mocks.mutateAsync.mockRejectedValue(new Error("TRIP_CLOSED"));
    const { result } = renderHook(() => useTripPlanningActions());

    await act(async () => {
      await expect(result.current.attachLoad("t-1", { loadId: "l-1", expectedVersion: 1 })).rejects.toThrow("TRIP_CLOSED");
    });
    expect(mocks.invalidate).not.toHaveBeenCalled();
    expect(result.current.isSubmitting).toBe(false);
  });
});
