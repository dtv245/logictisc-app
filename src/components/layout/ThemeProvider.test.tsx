import { render, screen } from "@testing-library/react";
import { Typography } from "antd";
import { I18nextProvider } from "react-i18next";
import { beforeEach, describe, expect, it } from "vitest";

import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { initializeAppI18n } from "@/locales";

describe("ThemeProvider", () => {
  beforeEach(() => window.localStorage.clear());

  const renderText = async () => {
    const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
    render(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <Typography.Text type="warning">Có nguy cơ trễ</Typography.Text>
        </ThemeProvider>
      </I18nextProvider>,
    );
    return getComputedStyle(screen.getByText("Có nguy cơ trễ")).color;
  };

  it("vẽ chữ cảnh báo bằng nâu đậm đọc được trên nền trắng", async () => {
    expect(await renderText()).toBe("rgb(146, 64, 14)");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("nhớ lựa chọn chế độ tối", async () => {
    window.localStorage.setItem("logistics_theme", "dark");
    expect(await renderText()).not.toBe("rgb(146, 64, 14)");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
