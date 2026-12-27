import { renderHook } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RuntimeConfigContext } from "@/config/runtimeConfigContext";
import type { RuntimeConfig } from "@/config/types";
import { useLarkShell } from "@/hooks/lark/useLarkShell";

const LARK = "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0 Safari/537.36 Lark/7.20.5 LarkLocale/vi_VN";
const render = (userAgent: string, larkShell?: boolean) => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  const config = { featureFlags: larkShell === undefined ? {} : { larkShell } } as unknown as RuntimeConfig;
  const wrapper = ({ children }: PropsWithChildren) => (
    <RuntimeConfigContext.Provider value={config}>{children}</RuntimeConfigContext.Provider>
  );
  return renderHook(() => useLarkShell(), { wrapper }).result.current;
};

describe("useLarkShell", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["trong Lark, cờ bật", LARK, true, true],
    ["trong Feishu, cờ bật", LARK.replaceAll("Lark", "Feishu"), true, true],
    ["trong Lark, cờ tắt", LARK, false, false],
    ["trong Lark, không khai cờ", LARK, undefined, false],
    ["trình duyệt thường, cờ bật", "Mozilla/5.0 Chrome/120.0 Safari/537.36", true, false],
  ])("%s", (_name, userAgent, flag, expected) => {
    expect(render(userAgent, flag)).toBe(expected);
  });
});
