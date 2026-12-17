/** SPLIT-01: queue counts, per-filter queue and paging guard of the dispatch page. */
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useDispatchQueue } from "@/hooks/tms-flow/useDispatchQueue";
import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";

type Workspace = Parameters<typeof useDispatchQueue>[0]["workspace"];

const shipment = (id: string, overrides: Partial<TmsShipmentView> = {}): TmsShipmentView =>
  ({
    id,
    number: id,
    name: `Load ${id}`,
    customerName: "ACME",
    originCity: "Hà Nội",
    destinationCity: "Hải Phòng",
    originAddress: "",
    destinationAddress: "",
    status: "ready",
    risk: "none",
    riskReasons: [],
    ...overrides,
  }) as unknown as TmsShipmentView;

const workspace = (overrides: Partial<Workspace> = {}): Workspace =>
  ({
    approvals: [],
    approvalIds: new Set<string>(),
    collection: undefined,
    loads: { hasNextPage: false, isFetchingNextPage: false, fetchNextPage: vi.fn() },
    riskCollection: undefined,
    riskLoads: undefined,
    riskShipments: undefined,
    shipments: [],
    unassignedCollection: undefined,
    unassignedLoads: undefined,
    unassignedShipments: undefined,
    allKnownShipments: undefined,
    ...overrides,
  }) as unknown as Workspace;

describe("useDispatchQueue", () => {
  it("prefers server totals and falls back to counting loaded shipments", () => {
    const shipments = [shipment("1", { risk: "at_risk" }), shipment("2", { assignedTruckId: "t1" })];
    const { result } = renderHook(() =>
      useDispatchQueue({
        workspace: workspace({ shipments, collection: { totalItems: 40 } } as Partial<Workspace>),
        filter: "all",
        query: "",
      }),
    );
    expect(result.current.counts).toEqual({ all: 40, atRisk: 1, unassigned: 1, approvals: 0 });
  });

  it("shows the unassigned list for the unassigned filter, narrowed by the search text", () => {
    const unassignedShipments = [shipment("1", { customerName: "Vinamilk" }), shipment("2")];
    const { result } = renderHook(() =>
      useDispatchQueue({
        workspace: workspace({ unassignedShipments } as Partial<Workspace>),
        filter: "unassigned",
        query: "vinamilk",
      }),
    );
    expect(result.current.queue.map((item) => item.id)).toEqual(["1"]);
  });

  it("asks for the next page once until the request settles", async () => {
    let settle: () => void = () => undefined;
    const fetchNextPage = vi.fn(() => new Promise<void>((resolve) => { settle = resolve; }));
    const { result } = renderHook(() =>
      useDispatchQueue({
        workspace: workspace({ loads: { hasNextPage: true, isFetchingNextPage: false, fetchNextPage } } as unknown as Partial<Workspace>),
        filter: "all",
        query: "",
      }),
    );
    act(() => {
      result.current.loadMoreShipments();
      result.current.loadMoreShipments();
    });
    expect(fetchNextPage).toHaveBeenCalledTimes(1);
    await act(async () => { settle(); });
    act(() => result.current.loadMoreShipments());
    expect(fetchNextPage).toHaveBeenCalledTimes(2);
  });
});
