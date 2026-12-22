import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { fetchPendingSuggestions } from "@/api/tms-flow/tmsFlow.api";
import { useNavLiveBadges } from "@/hooks/useNavLiveBadges";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";

vi.mock("@/api/tms-flow/tmsFlow.api", () => ({
  fetchPendingSuggestions: vi.fn(),
}));

vi.mock("@/api/drivers/driver-profile.api", () => ({
  driverProfileApi: {
    listExpiring: vi.fn(),
  },
}));

vi.mock("@/hooks/useCurrentTenant", () => ({
  useCurrentTenant: () => ({ tenant: { tenantKey: "tenant-mock" } }),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("useNavLiveBadges", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("trả về badge cho Duyệt AI và Tài xế sắp hết hạn khi có số liệu", async () => {
    vi.mocked(fetchPendingSuggestions).mockResolvedValue([
      { id: "sug-1" } as unknown as TmsAiSuggestion,
      { id: "sug-2" } as unknown as TmsAiSuggestion,
    ]);
    vi.mocked(driverProfileApi.listExpiring).mockResolvedValue({
      items: [{ id: "drv-1" }] as unknown as DriverExpiringItemView[],
      totalItems: 5,
      currentPage: 1,
      pageSize: 1,
      totalPages: 5,
      hasNext: true,
    });

    const { result } = renderHook(() => useNavLiveBadges(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current["app:tms-dispatch"]).toEqual({
        count: 2,
        status: "warning",
        tooltip: "2 đề xuất AI chờ duyệt",
      });
      expect(result.current["app:driver-expiring"]).toEqual({
        count: 5,
        status: "error",
        tooltip: "5 tài xế sắp hết hạn giấy tờ",
      });
    });
  });

  it("không gọi API và không trả về badge khi key không nằm trong allowedKeys", async () => {
    const allowedKeys = new Set(["app:tms-dashboard"]);

    const { result } = renderHook(() => useNavLiveBadges({ allowedKeys }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current).toEqual({});
    });

    expect(fetchPendingSuggestions).not.toHaveBeenCalled();
    expect(driverProfileApi.listExpiring).not.toHaveBeenCalled();
  });

  it("gắn số đề xuất chờ duyệt vào mục Điều phối khi menu chỉ còn mục này", async () => {
    vi.mocked(fetchPendingSuggestions).mockResolvedValue([
      { id: "sug-1" } as unknown as TmsAiSuggestion,
    ]);
    // Menu TMS sau Phase 3 chỉ còn Tổng quan và Điều phối; tab Chờ duyệt nằm trong Điều phối.
    const allowedKeys = new Set(["app:tms-dashboard", "app:tms-dispatch"]);

    const { result } = renderHook(() => useNavLiveBadges({ allowedKeys }), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current["app:tms-dispatch"]).toMatchObject({ count: 1, status: "warning" });
    });
    expect(driverProfileApi.listExpiring).not.toHaveBeenCalled();
  });

  it("trả về rỗng khi không có đơn chờ duyệt hay tài xế sắp hết hạn", async () => {
    vi.mocked(fetchPendingSuggestions).mockResolvedValue([]);
    vi.mocked(driverProfileApi.listExpiring).mockResolvedValue({
      items: [],
      totalItems: 0,
      currentPage: 1,
      pageSize: 1,
      totalPages: 0,
      hasNext: false,
    });

    const { result } = renderHook(() => useNavLiveBadges(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current).toEqual({});
    });
  });
});
