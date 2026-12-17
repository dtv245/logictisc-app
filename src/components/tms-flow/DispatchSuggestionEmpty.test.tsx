import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useCan: vi.fn(),
  useLoadAiDispatch: vi.fn(),
  useQueryClient: vi.fn(),
}));

vi.mock("@refinedev/core", () => ({ useCan: mocks.useCan }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: mocks.useQueryClient }));
vi.mock("@/hooks/ai/useLoadAiDispatch", () => ({ useLoadAiDispatch: mocks.useLoadAiDispatch }));

import { DispatchSuggestionEmpty } from "@/components/tms-flow/DispatchSuggestionEmpty";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.useCan.mockReturnValue({ data: { can: true } });
  mocks.useQueryClient.mockReturnValue({ invalidateQueries: vi.fn().mockResolvedValue(undefined) });
  mocks.useLoadAiDispatch.mockReturnValue({
    dispatchState: "not_started",
    capabilities: {},
    isLoading: false,
    isError: false,
    isRunning: false,
    runDispatch: vi.fn().mockResolvedValue({ summary: "Đã tạo 1 gợi ý", suggestions: [{ decisionId: "decision-1" }] }),
  });
});

it("starts dispatch for the focused load and refreshes pending suggestions", async () => {
  render(<DispatchSuggestionEmpty loadId="load-1" />);

  fireEvent.click(screen.getByRole("button", { name: "Tạo gợi ý chọn xe" }));

  await waitFor(() => {
    expect(mocks.useLoadAiDispatch).toHaveBeenCalledWith({ loadId: "load-1" });
    expect(mocks.useLoadAiDispatch.mock.results[0]?.value.runDispatch).toHaveBeenCalledOnce();
    expect(mocks.useQueryClient.mock.results[0]?.value.invalidateQueries).toHaveBeenCalledWith({ queryKey: ["tms"] });
  });
});

it("shows the backend reason when a run cannot produce a suggestion", () => {
  mocks.useLoadAiDispatch.mockReturnValue({
    dispatchState: "evidence_unavailable",
    capabilities: { canRerun: false },
    latestRunSummary: "Thiếu dữ liệu giờ lái đã xác thực.",
    isLoading: false,
    isError: false,
    isRunning: false,
  });

  render(<DispatchSuggestionEmpty loadId="load-1" />);

  expect(screen.getByText("Thiếu dữ liệu giờ lái đã xác thực.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Tạo gợi ý chọn xe" })).not.toBeInTheDocument();
});
