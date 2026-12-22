/**
 * SPLIT-07 characterization: the exact report requests useDashboardData makes
 * (url, query, enabled, cache and polling options) for one filter set, so the
 * split into smaller hooks cannot silently change cache keys or polling.
 */
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

type Call = Record<string, unknown> & { queryOptions: Record<string, unknown> };

const harness = vi.hoisted(() => ({ calls: [] as Call[], lists: [] as Call[], queries: [] as unknown[] }));

vi.mock("@/hooks/useCurrentTenant", () => ({
  useCurrentTenant: () => ({ tenant: { id: "tenant-a", tenantKey: "tenant-a", tenantName: "Tenant A" } }),
}));

vi.mock("@refinedev/core", () => ({
  useCan: () => ({ data: { can: true }, isLoading: false }),
  useCustom: (args: Call) => {
    harness.calls.push(args);
    return { data: undefined, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() };
  },
  useDataProvider: () => () => ({ custom: vi.fn() }),
  useList: (args: Call) => {
    harness.lists.push(args);
    return { data: { total: 0 }, isLoading: false, refetch: vi.fn() };
  },
}));

vi.mock("@tanstack/react-query", () => ({
  useQueries: (options: { queries: Array<Record<string, unknown>> }) => {
    harness.queries.push(
      ...options.queries.map((query) => Object.fromEntries(Object.entries(query).filter(([key]) => key !== "queryFn"))),
    );
    return options.queries.map(() => ({ data: undefined, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() }));
  },
}));

import { useDashboardData } from "@/hooks/dashboard/useDashboardData";

const describeRefetch = (value: unknown) => (typeof value === "function" ? "fn" : value);
const shape = (call: Call) => ({
  ...call,
  queryOptions: { ...call.queryOptions, refetchInterval: describeRefetch(call.queryOptions.refetchInterval) },
});

describe("useDashboardData requests", () => {
  it("issues the same report, count and monthly queries", () => {
    renderHook(() =>
      useDashboardData({
        preset: "custom",
        from: "2026-10-01",
        to: "2026-10-31",
        currency: "VND",
        comparePrevious: true,
        businessZoneId: "",
      }),
    );
    expect({
      custom: harness.calls.map(shape),
      lists: harness.lists.map(shape),
      monthly: harness.queries,
    }).toMatchSnapshot();
  });
});
