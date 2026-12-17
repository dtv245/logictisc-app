import { describe, expect, it } from "vitest";

import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { nextDispatchPageParam, sliceFallbackPage } from "@/utils/tms-flow/dispatchBoardPaging";

const page = (items: number, totalItems: number, totalPages: number, currentPage: number) => ({
  items: Array.from({ length: items }, (_, i) => i),
  totalItems,
  totalPages,
  currentPage,
});

describe("nextDispatchPageParam", () => {
  it("stops on a short page", () => {
    expect(nextDispatchPageParam(page(3, 100, 10, 1), 1, 20)).toBeUndefined();
  });

  it("follows totalPages when the server sends it", () => {
    expect(nextDispatchPageParam(page(20, 60, 3, 2), 2, 20)).toBe(3);
    expect(nextDispatchPageParam(page(20, 60, 3, 3), 3, 20)).toBeUndefined();
  });

  it("falls back to totalItems, and to the loaded page count when currentPage is 0", () => {
    expect(nextDispatchPageParam(page(20, 41, 0, 2), 2, 20)).toBe(3);
    expect(nextDispatchPageParam(page(20, 40, 0, 2), 2, 20)).toBeUndefined();
    expect(nextDispatchPageParam(page(20, 41, 0, 0), 1, 20)).toBe(2);
  });
});

describe("sliceFallbackPage", () => {
  const shipments = Array.from({ length: 5 }, (_, i) => ({ id: `s${i}`, raw: { id: `l${i}` } })) as unknown as TmsShipmentView[];

  it("returns the requested slice with page totals", () => {
    const result = sliceFallbackPage(shipments, 2, 2);
    expect(result.shipments.map((s) => s.id)).toEqual(["s2", "s3"]);
    expect(result.page).toEqual({
      items: [{ id: "l2" }, { id: "l3" }],
      totalItems: 5,
      totalPages: 3,
      currentPage: 2,
      pageSize: 2,
    });
  });

  it("reports one page for an empty list", () => {
    expect(sliceFallbackPage([], 1, 20).page.totalPages).toBe(1);
  });
});
