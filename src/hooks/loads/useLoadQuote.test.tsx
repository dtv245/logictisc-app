import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { buildLoadQuoteRequest, useLoadQuote, type LoadQuoteInput } from "@/hooks/loads/useLoadQuote";
import { ApiHttpError } from "@/lib/httpError";

const fetchLoadQuote = vi.hoisted(() => vi.fn());
vi.mock("@/api/loads/loadQuote.api", () => ({ fetchLoadQuote }));
vi.mock("@/hooks/auth/useCurrentTenant", () => ({ useCurrentTenant: () => ({ tenant: { tenantKey: "t1" } }) }));

const input: LoadQuoteInput = {
  customerId: "c-1",
  pickupDate: "2026-12-20",
  currency: "VND",
  service: "STANDARD",
  origin: { latitude: 10.7769, longitude: 106.7009 },
  destination: { latitude: 21.0285, longitude: 105.8542 },
};

const wrapper = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("buildLoadQuoteRequest", () => {
  it("lists every missing input and sends nothing", () => {
    expect(buildLoadQuoteRequest({ ...input, customerId: "", pickupDate: null, destination: input.origin })).toEqual({
      request: null,
      missing: ["customer", "pickupDate", "route"],
    });
  });

  it("builds the backend request without any distance or amount", () => {
    const { request } = buildLoadQuoteRequest(input);
    expect(request).toEqual({
      customerId: "c-1",
      pickupDate: "2026-12-20",
      currency: "VND",
      service: "STANDARD",
      originLatitude: 10.7769,
      originLongitude: 106.7009,
      destinationLatitude: 21.0285,
      destinationLongitude: 105.8542,
    });
  });
});

describe("useLoadQuote", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fetchLoadQuote.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("debounces, then reports ready; an input change makes the old quote stale", async () => {
    fetchLoadQuote.mockResolvedValueOnce({ subtotal: "100", resultHash: "a" }).mockResolvedValueOnce({ subtotal: "200", resultHash: "b" });
    const { result, rerender } = renderHook((props: LoadQuoteInput) => useLoadQuote(props), {
      initialProps: input,
      wrapper: wrapper(),
    });
    expect(result.current.status).toBe("pending");
    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.quote).toMatchObject({ subtotal: "100" });
    expect(fetchLoadQuote).toHaveBeenCalledTimes(1);

    rerender({ ...input, service: "EXPEDITED" });
    expect(result.current.status).toBe("stale");
    expect(result.current.quote).toBeNull();
    expect(result.current.previousQuote).toMatchObject({ subtotal: "100" });

    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    await waitFor(() => expect(result.current.quote).toMatchObject({ subtotal: "200" }));
    expect(fetchLoadQuote).toHaveBeenCalledTimes(2);
  });

  it("surfaces a missing rate rule as an error without retrying a client error", async () => {
    fetchLoadQuote.mockRejectedValue(
      new ApiHttpError({ statusCode: 400, code: "RATE_RULE_NOT_FOUND", message: "No rule", requestId: null }),
    );
    const { result } = renderHook(() => useLoadQuote(input), { wrapper: wrapper() });
    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error?.code).toBe("RATE_RULE_NOT_FOUND");
    expect(fetchLoadQuote).toHaveBeenCalledTimes(1);
  });

  it("stays incomplete and never calls the API without a customer", () => {
    const { result } = renderHook(() => useLoadQuote({ ...input, customerId: undefined }), { wrapper: wrapper() });
    expect(result.current.status).toBe("incomplete");
    expect(result.current.missing).toEqual(["customer"]);
    expect(fetchLoadQuote).not.toHaveBeenCalled();
  });
});
