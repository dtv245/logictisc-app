import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDialogSession } from "@/hooks/ui/useDialogSession";

describe("useDialogSession", () => {
  it("giữ nội dung trong lúc đóng và đổi id ở lần mở sau", () => {
    const first = { name: "ca 1" };
    const { rerender, result } = renderHook(({ current }) => useDialogSession(current), {
      initialProps: { current: undefined as { name: string } | undefined },
    });
    expect(result.current.shown).toBeUndefined();

    rerender({ current: first });
    const { id } = result.current;
    expect(result.current.shown).toBe(first);

    rerender({ current: undefined });
    expect(result.current).toEqual({ id, shown: first });

    rerender({ current: { name: "ca 1" } });
    expect(result.current.id).not.toBe(id);
  });
});
