import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { useMinuteClock } from "@/hooks/ui/useMinuteClock";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("nhích mỗi phút, dùng chung một bộ đếm và dọn khi không còn ai dùng", () => {
  vi.setSystemTime(new Date("2026-12-24T06:00:00Z"));
  const first = renderHook(() => useMinuteClock());
  const second = renderHook(() => useMinuteClock());
  expect(first.result.current).toBe(Date.parse("2026-12-24T06:00:00Z"));
  expect(vi.getTimerCount()).toBe(1);

  act(() => void vi.advanceTimersByTime(60_000));
  expect(first.result.current).toBe(Date.parse("2026-12-24T06:01:00Z"));
  expect(second.result.current).toBe(first.result.current);

  first.unmount();
  second.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
