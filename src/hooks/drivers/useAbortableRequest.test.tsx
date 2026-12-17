import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useAbortableRequest } from "@/hooks/drivers/useAbortableRequest";

const deferred = <T,>() => {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};

describe("useAbortableRequest", () => {
  it("loads data and clears the loading flag", async () => {
    const { result } = renderHook(() => useAbortableRequest<string>());
    await act(() => result.current.run(async () => "row"));
    expect(result.current.data).toBe("row");
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it("keeps the error of a failed request", async () => {
    const { result } = renderHook(() => useAbortableRequest<string>());
    await act(() => result.current.run(async () => { throw new Error("boom"); }));
    expect((result.current.error as Error).message).toBe("boom");
    expect(result.current.loading).toBe(false);
  });

  it("ignores the answer of a request replaced by a newer one", async () => {
    const { result } = renderHook(() => useAbortableRequest<string>());
    const first = deferred<string>();
    let firstSignal: AbortSignal | undefined;
    let firstRun: Promise<void> = Promise.resolve();
    act(() => { firstRun = result.current.run((signal) => { firstSignal = signal; return first.promise; }); });
    await act(() => result.current.run(async () => "second"));
    await act(async () => { first.resolve("first"); await firstRun; });
    expect(firstSignal?.aborted).toBe(true);
    expect(result.current.data).toBe("second");
  });

  it("shows ready data and resets everything", async () => {
    const { result } = renderHook(() => useAbortableRequest<string>());
    act(() => result.current.show("local"));
    expect(result.current.data).toBe("local");
    act(() => result.current.reset());
    expect(result.current.data).toBeUndefined();
    expect(result.current.error).toBeUndefined();
    expect(result.current.loading).toBe(false);
  });
});
