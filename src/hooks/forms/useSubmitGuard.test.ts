import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";

describe("useSubmitGuard", () => {
  it("drops a second concurrent submit while the first is pending", async () => {
    const { result } = renderHook(() => useSubmitGuard());
    let resolveFirst: () => void = () => undefined;
    const send = vi.fn()
      .mockImplementationOnce(() => new Promise<void>((resolve) => {
        resolveFirst = resolve;
      }))
      .mockResolvedValueOnce(undefined);

    const first = result.current(send);
    const second = result.current(send);
    expect(send).toHaveBeenCalledTimes(1);

    resolveFirst();
    await Promise.all([first, second]);

    await result.current(send);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("releases the lock when the request rejects so the user can retry", async () => {
    const { result } = renderHook(() => useSubmitGuard());
    const send = vi.fn()
      .mockRejectedValueOnce(new Error("409 conflict"))
      .mockResolvedValueOnce("ok");

    await expect(result.current(send)).rejects.toThrow("409 conflict");
    await expect(result.current(send)).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
  });
});
