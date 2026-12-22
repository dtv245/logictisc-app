import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { TmsContextBar } from "@/components/tms-flow/TmsContextBar";

const renderBar = (props: Partial<Parameters<typeof TmsContextBar>[0]> = {}) =>
  render(
    <MemoryRouter>
      <TmsContextBar
        active="dispatch"
        buildUrl={(target) => `/${target}`}
        context={{ shipmentId: "load-1", truckId: "truck-1" }}
        shipmentLabel="#1924"
        testIdPrefix="bar"
        truckLabel="51C-12345"
        {...props}
      />
    </MemoryRouter>,
  );

describe("TmsContextBar", () => {
  it("shows the context chips and exactly one navigation group", () => {
    renderBar();

    const bar = screen.getByTestId("tms-context-bar");
    expect(bar).toHaveTextContent("Lô #1924");
    expect(bar).toHaveTextContent("Xe 51C-12345");
    // Each action appears exactly once; inline page navs were removed.
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.getAllByTestId("bar-dispatch")).toHaveLength(1);
    expect(screen.getAllByTestId("bar-liveTracking")).toHaveLength(1);
    expect(screen.getAllByTestId("bar-trips")).toHaveLength(1);
    // The current screen is rendered disabled, not hidden.
    expect(screen.getByTestId("bar-dispatch")).toBeDisabled();
  });

  it("names the truck by plate with the fleet code small beside it", () => {
    const { rerender } = renderBar({ truckLabel: "36C-334.45", truckCode: "TRK-020" });
    expect(screen.getByTestId("tms-context-bar")).toHaveTextContent("Xe 36C-334.45");
    expect(screen.getByTestId("tms-context-truck-code")).toHaveTextContent("TRK-020");

    // No plate on file: the code is the name, and is not repeated.
    rerender(
      <MemoryRouter>
        <TmsContextBar
          active="dispatch"
          buildUrl={(target) => `/${target}`}
          context={{ truckId: "truck-1" }}
          truckCode="TRK-020"
          truckLabel="TRK-020"
        />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId("tms-context-truck-code")).not.toBeInTheDocument();
  });

  it("hides the approvals action unless the load has a proposal", () => {
    const { rerender } = renderBar();
    expect(screen.queryByTestId("bar-approvals")).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <TmsContextBar
          active="dispatch"
          buildUrl={(target) => `/${target}`}
          context={{ shipmentId: "load-1", truckId: "truck-1" }}
          hasApproval
          testIdPrefix="bar"
        />
      </MemoryRouter>,
    );
    expect(screen.getAllByTestId("bar-approvals")).toHaveLength(1);
  });
});
