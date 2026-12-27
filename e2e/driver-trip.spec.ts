import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";

const FLAGS = ["driverTripLink"];
const DRIVER = { flags: FLAGS, samples: true, signedOut: true };

test.use({ viewport: { height: 844, width: 390 } });

test("trang tài xế: cờ tắt thì địa chỉ ra trang 404", async ({ page }) => {
  await openApp(page, "/t/new", { samples: true, signedOut: true });
  await expect(page.getByText("404")).toBeVisible();
});

test("trang tài xế: chưa có API thì báo chưa kết nối, không cần đăng nhập và không gọi API nào", async ({ page }) => {
  const calls = await openApp(page, "/t/new", { flags: FLAGS, signedOut: true });
  await expect(page.getByText("Chưa kết nối")).toBeVisible();
  await expect(page).toHaveURL(/\/t\/new$/);
  expect(calls).toEqual([]);
});

test("chuyến hôm nay: mất sóng vẫn nhận chuyến được, có mạng thì tự gửi", async ({ context, page }) => {
  await openApp(page, "/t/new", DRIVER);
  await expect(page.getByText("CX-0312, Dĩ An đến Cần Thơ")).toBeVisible();
  await expectNoRawTranslationKeys(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Nhận chuyến" }).click();
  await expect(page.getByRole("link", { name: "Đi đến điểm 1, còn 12 km" })).toBeVisible();
  await expect(page.getByText(/1 việc chưa tới văn phòng/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/1 việc chưa tới văn phòng/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
