import { initializeAppI18n } from "@/locales";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "@/App";

describe("customer public route", () => {
  afterEach(() => { window.history.replaceState({}, "", "/"); });

  it("renders without loading backend runtime config", async () => {
    window.history.replaceState({}, "", "/customer");
    const loadConfig = vi.fn(async () => { throw new Error("backend unavailable"); });
    const probeApiHealth = vi.fn(async () => { throw new Error("backend unavailable"); });
    const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
    render(<App i18n={i18n} loadConfig={loadConfig} probeApiHealth={probeApiHealth} />);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(/Vận chuyển.*hàng hóa.*thông minh\./i);
    expect(loadConfig).not.toHaveBeenCalled();
    expect(probeApiHealth).not.toHaveBeenCalled();
  });
});
