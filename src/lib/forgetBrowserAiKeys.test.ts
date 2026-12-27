import { afterEach, describe, expect, it, vi } from "vitest";

import { forgetBrowserAiKeys } from "@/lib/forgetBrowserAiKeys";

describe("forgetBrowserAiKeys", () => {
  afterEach(() => vi.restoreAllMocks());

  it("xóa khóa API mà hộp cài đặt AI cũ để lại, giữ nguyên các lựa chọn khác", () => {
    window.localStorage.setItem("logistics_ai_dispatch_settings", JSON.stringify({ providers: { openai: { apiKey: "khóa-giả" } } }));
    window.localStorage.setItem("logistics_theme", "dark");

    forgetBrowserAiKeys();

    expect(window.localStorage.getItem("logistics_ai_dispatch_settings")).toBeNull();
    expect(window.localStorage.getItem("logistics_theme")).toBe("dark");
    window.localStorage.removeItem("logistics_theme");
  });

  it("trình duyệt chặn lưu trữ thì app vẫn mở được", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("bị chặn"); });
    expect(forgetBrowserAiKeys).not.toThrow();
  });
});
