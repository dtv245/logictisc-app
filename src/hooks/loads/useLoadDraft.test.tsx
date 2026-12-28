import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useLoadDraft } from "@/hooks/loads/useLoadDraft";

vi.mock("@/hooks/auth/useCurrentUser", () => ({ useCurrentUser: () => ({ data: { id: "u1", tenantKey: "t1" } }) }));

const KEY = "logisticsx.loadDraft.t1.u1";
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "null") as { values: Record<string, unknown> } | null;

describe("useLoadDraft", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("tự lưu một lần sau khi ngừng nhập", () => {
    const { result } = renderHook(() => useLoadDraft());
    act(() => result.current.autosave(() => ({ notes: "Gọi" })));
    act(() => result.current.autosave(() => ({ notes: "Gọi trước" })));
    expect(stored()).toBeNull();
    act(() => void vi.advanceTimersByTime(1000));
    expect(stored()?.values).toEqual({ notes: "Gọi trước" });
    expect(result.current.savedAt).not.toBeNull();
    expect(result.current.offered).toBeNull();
  });

  it("không ghi đè bản nháp cũ khi người dùng chưa chọn dùng tiếp hay bỏ", () => {
    localStorage.setItem(KEY, JSON.stringify({ savedAt: "2026-12-26T08:00:00Z", values: { notes: "Đơn cũ" } }));
    const { result } = renderHook(() => useLoadDraft());
    expect(result.current.offered?.values).toEqual({ notes: "Đơn cũ" });

    act(() => result.current.autosave(() => ({ notes: "Đơn mới" })));
    act(() => void vi.advanceTimersByTime(5000));
    expect(stored()?.values).toEqual({ notes: "Đơn cũ" });

    act(() => result.current.resume());
    act(() => result.current.autosave(() => ({ notes: "Đơn cũ, đã sửa" })));
    act(() => void vi.advanceTimersByTime(1000));
    expect(stored()?.values).toEqual({ notes: "Đơn cũ, đã sửa" });
  });

  it("tạo đơn xong thì lượt tự lưu đang chờ không ghi lại bản nháp đã bỏ", () => {
    const { result } = renderHook(() => useLoadDraft());
    act(() => result.current.autosave(() => ({ notes: "Gọi" })));
    act(() => result.current.clear());
    act(() => void vi.advanceTimersByTime(5000));
    expect(stored()).toBeNull();
  });
});
