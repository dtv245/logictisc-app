import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";

test("đăng nhập: chưa có phiên thì thấy hai cách vào, trên điện thoại không cuộn ngang", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  const calls = await openApp(page, "/loads", { signedOut: true });

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("button", { name: "Đăng nhập bằng Lark" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Đăng nhập bằng tài khoản công ty" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // Chưa đăng nhập thì không đọc dữ liệu nào của công ty.
  expect(calls).toEqual([]);
});
