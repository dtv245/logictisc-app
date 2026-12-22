import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  PendingSuggestionChangedError,
} from "@/hooks/tms-flow/useAiDecisionActions";
import type { TmsApproval } from "@/types/tms-flow/tmsFlow.types";

const mocks = vi.hoisted(() => ({
  approveIfCurrent: vi.fn(),
  clearError: vi.fn(),
  useCan: vi.fn(),
}));

vi.mock("@refinedev/core", () => ({ useCan: mocks.useCan }));
vi.mock("@/hooks/tms-flow/useAiDecisionActions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/tms-flow/useAiDecisionActions")>();
  return {
    ...actual,
    useAiDecisionActions: () => ({
      approveIfCurrent: mocks.approveIfCurrent,
      clearError: mocks.clearError,
      pending: false,
      error: null,
    }),
  };
});

import { ApproveSelectedSuggestionsModal } from "@/components/tms-flow/ApproveSelectedSuggestionsModal";

const approval = {
  suggestion: {
    decisionId: "decision-1",
    truckId: "truck-1",
    truckNumber: "TRK-1",
    driverId: "driver-1",
    driverName: "Nguyễn An",
    status: "SUGGESTED",
    reasoning: "Xe phù hợp",
  },
  load: { id: "load-1", number: 101, originCity: "Hà Nội", destinationCity: "Đà Nẵng" },
} as unknown as TmsApproval;

describe("ApproveSelectedSuggestionsModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useCan.mockReturnValue({ data: { can: true } });
    mocks.approveIfCurrent.mockResolvedValue({ status: "APPROVED" });
  });

  it("clears local and action errors when closed and reopened", async () => {
    mocks.approveIfCurrent.mockRejectedValue(new Error("API tạm lỗi"));
    const props = { approvals: [approval], onClose: vi.fn(), open: true };
    const view = render(<ApproveSelectedSuggestionsModal {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Xác nhận gán 1 chuyến" }));
    await screen.findByText(/API tạm lỗi/);
    const clearCountBeforeClose = mocks.clearError.mock.calls.length;

    view.rerender(<ApproveSelectedSuggestionsModal {...props} open={false} />);
    await waitFor(() => {
      expect(mocks.clearError.mock.calls.length).toBeGreaterThan(clearCountBeforeClose);
    });

    view.rerender(<ApproveSelectedSuggestionsModal {...props} open />);
    await waitFor(() => expect(screen.queryByText(/API tạm lỗi/)).not.toBeInTheDocument());
  });

  it("warns and does not send approvals that lack evidence", () => {
    const missingEvidence = {
      ...approval,
      load: undefined,
      suggestion: { ...approval.suggestion, driverName: undefined },
    } as TmsApproval;
    render(
      <ApproveSelectedSuggestionsModal
        approvals={[missingEvidence]}
        onClose={vi.fn()}
        open
      />,
    );

    expect(screen.getByText("Một số đề xuất chưa đủ bằng chứng để duyệt")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Xác nhận gán 0 chuyến" })).toBeDisabled();
    expect(mocks.approveIfCurrent).not.toHaveBeenCalled();
  });

  it("approves only evidence-complete items in a mixed batch", async () => {
    const missingEvidence = {
      ...approval,
      load: undefined,
      suggestion: { ...approval.suggestion, decisionId: "decision-missing" },
    } as TmsApproval;
    render(
      <ApproveSelectedSuggestionsModal
        approvals={[missingEvidence, approval]}
        onClose={vi.fn()}
        open
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Xác nhận gán 1 chuyến" }));

    await waitFor(() => expect(mocks.approveIfCurrent).toHaveBeenCalledOnce());
    expect(mocks.approveIfCurrent).toHaveBeenCalledWith(expect.objectContaining({
      decisionId: "decision-1",
      suggestion: approval.suggestion,
    }));
  });

  it("stops the batch when a pending suggestion changed on the server", async () => {
    mocks.approveIfCurrent.mockRejectedValue(new PendingSuggestionChangedError());
    const onClose = vi.fn();
    render(
      <ApproveSelectedSuggestionsModal
        approvals={[approval, { ...approval, suggestion: { ...approval.suggestion, decisionId: "decision-2" } }]}
        onClose={onClose}
        open
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Xác nhận gán 2 chuyến" }));

    expect(await screen.findByText(/đã thay đổi trên hệ thống/)).toBeInTheDocument();
    expect(mocks.approveIfCurrent).toHaveBeenCalledOnce();
    expect(mocks.approveIfCurrent).toHaveBeenCalledWith(expect.objectContaining({
      decisionId: "decision-1",
      suggestion: approval.suggestion,
    }));
    expect(onClose).not.toHaveBeenCalled();
  });
});
