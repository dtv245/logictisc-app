/** Popup tạo lô thật trên màn Điều phối; `DispatchPage.test.tsx` thay popup này bằng bản giả. */
import { fireEvent, screen } from "@testing-library/react";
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

it("DispatchPage mở LoadCreateModal khi bấm 'Tạo lô hàng' thay vì chuyển trang", async () => {
  await renderWithRefine(<DispatchPage />);

  fireEvent.click(screen.getByRole("button", { name: "Tạo lô hàng" }));

  expect(await screen.findByRole("dialog")).toBeInTheDocument();
  expect(screen.getByText("Điểm giao hàng")).toBeInTheDocument();
  expect(screen.getByText("Điểm lấy hàng")).toBeInTheDocument();
});
