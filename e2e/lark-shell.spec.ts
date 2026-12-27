import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { overviewApi } from "./fixtures/overviewApi";

const FLAGS = ["larkShell"];

test.describe("mở trong Lark", () => {
  test.use({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36 Lark/7.20.5" });

  test("máy tính: bỏ đầu trang, menu chỉ còn biểu tượng và vẫn mở rộng được", async ({ page }) => {
    await openApp(page, "/tms", { api: overviewApi(), flags: FLAGS });
    await expect(page.getByRole("heading", { name: "Tổng quan" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    const menu = page.locator(".app-sider");
    await expect(menu).toHaveCSS("width", "56px");
    await page.getByRole("button", { name: "Mở rộng thanh điều hướng" }).click();
    await expect(menu).toHaveCSS("width", "220px");
  });

  test("cờ tắt thì vẫn là khung thường", async ({ page }) => {
    await openApp(page, "/tms", { api: overviewApi() });
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.locator(".app-sider")).toHaveCSS("width", "220px");
  });
});

test("trình duyệt thường không đổi khung dù cờ bật", async ({ page }) => {
  await openApp(page, "/tms", { api: overviewApi(), flags: FLAGS });
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.locator(".app-sider")).toHaveCSS("width", "220px");
});
