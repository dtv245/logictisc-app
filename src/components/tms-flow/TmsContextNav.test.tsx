import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useNavigate: () => navigate,
}));

import { TmsContextNav } from "@/components/tms-flow/TmsContextNav";

const buildUrl = vi.fn((target: string) => `/built/${target}`);

const renderNav = (
  props: Partial<ComponentProps<typeof TmsContextNav>> = {},
) =>
  render(
    <TmsContextNav
      buildUrl={buildUrl}
      context={{ shipmentId: "load-1", truckId: "truck-1" }}
      {...props}
    />,
  );

describe("TmsContextNav", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hides approvals without a proposal and navigates with the built URL", () => {
    renderNav({ hasApproval: false });

    expect(screen.queryByTestId("tms-nav-approvals")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tms-nav-dispatch"));
    expect(navigate).toHaveBeenCalledWith("/built/dispatch");
  });

  it("shows approvals when a proposal exists", () => {
    renderNav({ hasApproval: true });
    expect(screen.getByTestId("tms-nav-approvals")).toBeInTheDocument();
  });

  it("disables live tracking and trips without a truck", () => {
    renderNav({ context: { shipmentId: "load-1" } });

    expect(screen.getByTestId("tms-nav-liveTracking")).toBeDisabled();
    expect(screen.getByTestId("tms-nav-trips")).toBeDisabled();
  });

  it("opens trip detail when a trip id is present", () => {
    renderNav({
      context: { shipmentId: "load-1", truckId: "truck-1", tripId: "trip-1" },
    });

    fireEvent.click(screen.getByTestId("tms-nav-tripShow"));
    expect(navigate).toHaveBeenCalledWith("/built/tripShow");
  });

  it("disables the current screen", () => {
    renderNav({ active: "dispatch" });
    expect(screen.getByTestId("tms-nav-dispatch")).toBeDisabled();
    expect(screen.getByTestId("tms-nav-dispatch")).toHaveAttribute("aria-current", "page");
    expect(screen.getByTestId("tms-nav-dispatch")).toHaveClass("is-active");
  });
});
