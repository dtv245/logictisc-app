import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DispatchWorkspacePage } from "@/pages/tms-flow/DispatchWorkspacePage";

const state = vi.hoisted(() => ({ canApprove: true, navigate: vi.fn() }));

vi.mock("@refinedev/core", () => ({
  useCan: () => ({ data: { can: state.canApprove }, isLoading: false }),
}));
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => state.navigate,
}));
vi.mock("@/hooks/tms-flow/useTmsContext", async () => {
  const { buildTmsUrl } = await import("@/utils/tms-flow/navigation");
  return { useTmsContext: () => ({ buildUrl: (target: Parameters<typeof buildTmsUrl>[0]) => buildTmsUrl(target) }) };
});
vi.mock("@/pages/tms-flow/DispatchPage", () => ({
  DispatchPage: ({ approvalsOnly, renderTabs }: { approvalsOnly?: boolean; renderTabs?: (count?: number) => ReactNode }) => (
    <div data-testid={approvalsOnly ? "approvals-page" : "queue-page"}>{renderTabs?.(3)}</div>
  ),
}));
vi.mock("@/pages/tms-flow/LiveTrackingPage", () => ({
  LiveTrackingPage: ({ renderTabs }: { renderTabs?: (count?: number) => ReactNode }) => (
    <div data-testid="tracking-page">{renderTabs?.()}</div>
  ),
}));

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <DispatchWorkspacePage />
    </MemoryRouter>,
  );

describe("DispatchWorkspacePage", () => {
  beforeEach(() => {
    state.canApprove = true;
    state.navigate.mockReset();
  });

  it("renders the queue tab without ?tab=", () => {
    renderAt("/tms/dispatch");
    expect(screen.getByTestId("queue-page")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Chờ duyệt (3)" })).toBeInTheDocument();
  });

  it("renders LiveTrackingPage for ?tab=tracking", () => {
    renderAt("/tms/dispatch?tab=tracking");
    expect(screen.getByTestId("tracking-page")).toBeInTheDocument();
  });

  it("falls back to the queue and hides the approvals option without permission", () => {
    state.canApprove = false;
    renderAt("/tms/dispatch?tab=approvals");
    expect(screen.getByTestId("queue-page")).toBeInTheDocument();
    expect(screen.queryByTestId("approvals-page")).not.toBeInTheDocument();
    expect(screen.queryByText(/Chờ duyệt/)).not.toBeInTheDocument();
  });

  it("navigates to a URL with ?tab= when a tab is clicked", () => {
    renderAt("/tms/dispatch");
    fireEvent.click(screen.getByText("Theo dõi xe"));
    expect(state.navigate).toHaveBeenCalledWith("/tms/dispatch?tab=tracking");
    fireEvent.click(screen.getByRole("radio", { name: "Chờ duyệt (3)" }));
    expect(state.navigate).toHaveBeenCalledWith("/tms/dispatch?tab=approvals");
  });
});
