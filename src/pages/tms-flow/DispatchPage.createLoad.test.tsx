/** Lối sang trang tạo đơn trên màn Điều phối. */
import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { DispatchPage } from "@/pages/tms-flow/DispatchPage";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/hooks/tms-flow/useTmsWorkspace", () => ({
  useTmsWorkspace: () => ({
    approvals: [],
    approvalIds: new Set<string>(),
    approvalsError: null,
    collection: { items: [], totalItems: 0, truncated: false },
    error: null,
    generatedAt: 1700000000000,
    isLoading: false,
    loads: { refetch: vi.fn() },
    pending: { refetch: vi.fn() },
    shipments: [],
    statuses: { refetch: vi.fn() },
    trucks: { data: { items: [] }, refetch: vi.fn() },
    trucksError: null,
  }),
}));
vi.mock("@/hooks/tms-flow/useTmsQueries", () => ({
  useTmsTimeline: () => ({ data: { events: [] }, error: null, isLoading: false, isInitialLoading: false, refetch: vi.fn() }),
  useTmsLoad: () => ({ data: undefined, isInitialLoading: false }),
}));
vi.mock("@/components/map/TmsFlowMap", () => ({
  TmsFlowMap: () => <div data-testid="mock-tms-map" />,
}));

it("nút Tạo đơn hàng dẫn sang trang tạo đơn", async () => {
  await renderWithRefine(<DispatchPage />);

  expect(screen.getByRole("link", { name: /Tạo đơn hàng$/ })).toHaveAttribute("href", "/loads/create");
});
