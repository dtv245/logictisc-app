import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import { DISPATCH_SEARCH_STORAGE_KEY } from "@/utils/tms-flow/navigation";

const wrapperFor = (entry: string) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
  );
  Wrapper.displayName = "MemoryRouterWrapper";
  return Wrapper;
};

afterEach(() => {
  window.sessionStorage.clear();
});

describe("useTmsContext", () => {
  it("reads the shipment/truck/trip ids from the URL and the legacy load alias", () => {
    const { result } = renderHook(() => useTmsContext(), {
      wrapper: wrapperFor(
        "/tms/dispatch?load=load-1&truck=truck-1&filter=at-risk&q=abc",
      ),
    });

    expect(result.current.shipmentId).toBe("load-1");
    expect(result.current.truckId).toBe("truck-1");
    expect(result.current.tripId).toBeNull();
    expect(result.current.filter).toBe("at-risk");
    expect(result.current.q).toBe("abc");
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

  it("builds a dispatch URL from the remembered dispatch search", () => {
    window.sessionStorage.setItem(
      DISPATCH_SEARCH_STORAGE_KEY,
      "filter=at-risk&q=abc&truck=old-truck",
    );

    const { result } = renderHook(() => useTmsContext(), {
      wrapper: wrapperFor("/tms/live-tracking?truck=truck-1&shipment=load-1"),
    });

    expect(result.current.buildUrl("dispatch", { shipmentId: "load-1" })).toBe(
      "/tms/dispatch?filter=at-risk&q=abc&shipment=load-1",
    );
  });
});
