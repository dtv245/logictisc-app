import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";

const wrapperFor = (entry: string) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
  );
  Wrapper.displayName = "MemoryRouterWrapper";
  return Wrapper;
};

describe("useTmsContext", () => {
  it("reads the shipment/truck/trip ids from the URL and the legacy load alias", () => {
    const { result } = renderHook(() => useTmsContext(), {
      wrapper: wrapperFor(
        "/tms/dispatch?load=load-1&truck=truck-1",
      ),
    });

    expect(result.current.shipmentId).toBe("load-1");
    expect(result.current.truckId).toBe("truck-1");
    expect(result.current.tripId).toBeNull();
  });

  it("uses route-path ids supplied by detail pages", () => {
    const { result } = renderHook(
      () =>
        useTmsContext({ shipmentId: "path-load", tripId: "path-trip" }),
      { wrapper: wrapperFor("/trips/show/path-trip") },
    );

    expect(result.current.shipmentId).toBe("path-load");
    expect(result.current.tripId).toBe("path-trip");
  });

  it("carries the current ids into the next screen", () => {
    const { result } = renderHook(() => useTmsContext(), {
      wrapper: wrapperFor("/tms/live-tracking?truck=truck-1&shipment=load-1"),
    });

    expect(result.current.buildUrl("dispatch")).toBe("/tms/dispatch?shipment=load-1");
    expect(result.current.buildUrl("trips", { shipmentId: null })).toBe("/trips?truck=truck-1");
  });
});
