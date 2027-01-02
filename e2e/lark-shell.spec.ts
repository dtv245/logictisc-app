import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { overviewApi } from "./fixtures/overviewApi";

const FLAGS = ["larkShell"];
const PHONE = { height: 844, width: 390 };

test.describe("mở trong Lark", () => {
  test.use({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36 Lark/7.20.5" });

  test("máy tính: bỏ đầu trang, menu chỉ còn biểu tượng và vẫn mở rộng được", async ({ page }) => {
    await openApp(page, "/tms", { api: overviewApi(), flags: FLAGS });
    await expect(page.getByRole("heading", { name: "Tổng quan" })).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    const menu = page.locator(".app-sider");
    await expect(menu).toHaveCSS("width", "64px");
    await page.getByRole("button", { name: "Mở rộng thanh điều hướng" }).click();
    await expect(menu).toHaveCSS("width", "220px");
  });

  test("điện thoại: bốn con số, việc của tôi và thanh chuyển mục ở đáy", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await openApp(page, "/tms", { api: overviewApi(), flags: FLAGS });
    await expect(page.getByText("Chào Lan, có 5 việc cần làm")).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    // Chưa có API đếm đơn thiếu POD thì nói là chưa có số, không ghi 0.
    await expect(page.getByRole("listitem").filter({ hasText: "Thiếu POD" })).toContainText("Chưa có số liệu");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const tabs = page.getByRole("navigation", { name: "Chuyển mục" });
    await tabs.getByRole("link", { name: "Chuyến xe" }).click();
    await expect(page).toHaveURL(/\/trips/);
    await expect(tabs.getByRole("link", { name: "Chuyến xe" })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("button", { name: "Thêm" }).click();
    await page.getByRole("menuitem", { name: "Tài liệu" }).click();
    await expect(page).toHaveURL(/\/documents/);
  });

  test("cờ tắt thì vẫn là khung thường", async ({ page }) => {
    await openApp(page, "/tms", { api: overviewApi() });
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.locator(".app-sider")).toHaveCSS("width", "64px");
    await expect(page.locator(".app-brand")).toBeVisible();
    await expect(page.getByRole("button", { name: "Tìm đơn, chuyến, biển số" })).toBeVisible();
  });
});

test("trình duyệt thường không đổi khung dù cờ bật", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await openApp(page, "/tms", { api: overviewApi(), flags: FLAGS });
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Chuyển mục" })).toHaveCount(0);
});
