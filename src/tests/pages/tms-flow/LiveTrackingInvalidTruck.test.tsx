/**
 * Deep link to a truck that is missing/unauthorized must show an empty state
 * with a way back, never silently fall back to the first truck in the list.
 */

import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/tms-flow/useTmsWorkspace", () => ({
  useTmsWorkspace: () => ({
    trucks: {
      data: {
        items: [
          {
            id: "truck-1",
            number: "TRK-1",
            status: "available",
            licensePlate: "51C-11111",
            type: "BOX_TRUCK",
            currentLocationLatitude: 10.7,
            currentLocationLongitude: 106.7,
          },
        ],
      },
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    },
    shipments: [],
    trucksError: null,
    loads: {
      data: { items: [] },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    },
  }),
}));

vi.mock("@/components/map/MapShell", () => ({
  MapShell: ({
    top,
    left,
    right,
    bottom,
    children,
  }: {
    top?: ReactNode;
    left?: ReactNode;
    right?: ReactNode;
    bottom?: ReactNode;
    children?: ReactNode;
  }) => (
    <div>
      <div data-testid="shell-top">{top}</div>
      <div data-testid="shell-left">{left}</div>
      <div data-testid="shell-right">{right}</div>
      <div data-testid="shell-bottom">{bottom}</div>
      <div data-testid="shell-map">{children}</div>
    </div>
  ),
}));

vi.mock("@/components/map/DispatchMapLayers", () => ({
  DispatchMapLayers: () => null,
}));

vi.mock("@/components/map/TerminalLayer", () => ({
  MapTerminals: () => null,
}));

vi.mock("@/components/map/MapContext", () => ({
  useMap: () => null,
}));

vi.mock("@/components/map/mapStyleSafety", () => ({
  isMapStyleReady: () => true,
}));

vi.mock("@/hooks/useRouteEstimate", () => ({
  useRouteEstimate: () => ({
    estimate: null,
    isLoading: false,
    isError: false,
  }),
}));

import { LiveTrackingPage } from "@/pages/tms-flow/LiveTrackingPage";

const renderPage = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <LiveTrackingPage />
    </MemoryRouter>,
  );

describe("LiveTrackingPage invalid truck state", () => {
  it("shows an empty state instead of selecting the first truck", () => {
    renderPage("/tms/live-tracking?truck=missing-truck");

    expect(
      screen.getByText("Xe không tồn tại hoặc bạn không có quyền xem."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Về điều phối" })).toBeInTheDocument();
  });

  it("selects a truck from ?truck= when it exists", () => {
    renderPage("/tms/live-tracking?truck=truck-1");

    expect(
      screen.queryByText("Xe không tồn tại hoặc bạn không có quyền xem."),
    ).not.toBeInTheDocument();
    expect(screen.getByText("51C-11111")).toBeInTheDocument();
  });
});
