/** Giả bề rộng màn cho jsdom: các câu `min-width` và `max-width` trả lời theo số này. */
import { vi } from "vitest";

export const setScreenWidth = (width: number) => {
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("matchMedia", (query: string) => {
    const limits = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/gu)];
    return {
      addEventListener: () => undefined,
      addListener: () => undefined,
      dispatchEvent: () => false,
      matches: limits.length > 0
        && limits.every(([, side, limit]) => (side === "min" ? width >= Number(limit) : width <= Number(limit))),
      media: query,
      onchange: null,
      removeEventListener: () => undefined,
      removeListener: () => undefined,
    };
  });
};
