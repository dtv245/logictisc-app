import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRecentPayrolls } from "@/hooks/payroll/useRecentPayrolls";
import { payrollId } from "@/tests/fixtures/payroll";

const user = vi.hoisted(() => ({ current: { id: "user-1", tenantKey: "acme" } as { id: string; tenantKey: string } | undefined }));
vi.mock("@/hooks/auth/useCurrentUser", () => ({ useCurrentUser: () => ({ data: user.current }) }));
const other = "77777777-7777-4777-8777-777777777777";

describe("bảng lương đã mở trên máy này", () => {
  beforeEach(() => {
    localStorage.clear();
    user.current = { id: "user-1", tenantKey: "acme" };
  });

  it("nhớ bảng mới mở lên đầu, bỏ được, và chỉ lưu mã", () => {
    const { result } = renderHook(() => useRecentPayrolls());
    act(() => result.current.remember(payrollId));
    act(() => result.current.remember(other));
    expect(result.current.ids).toEqual([other, payrollId]);
    expect(JSON.parse(localStorage.getItem("logisticsx.recentPayrolls.acme.user-1") ?? "")).toEqual([other, payrollId]);
    act(() => result.current.forget(other));
    expect(result.current.ids).toEqual([payrollId]);
  });

  it("người khác hoặc công ty khác trên cùng máy không thấy", () => {
    const { rerender, result } = renderHook(() => useRecentPayrolls());
    act(() => result.current.remember(payrollId));
    user.current = { id: "user-1", tenantKey: "other" };
    rerender();
    expect(result.current.ids).toEqual([]);
  });

  it("chưa biết ai đang dùng thì không ghi gì", () => {
    user.current = undefined;
    const { result } = renderHook(() => useRecentPayrolls());
    act(() => result.current.remember(payrollId));
    expect(localStorage).toHaveLength(0);
    expect(result.current.ids).toEqual([]);
  });
});
