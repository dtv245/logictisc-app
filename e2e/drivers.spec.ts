/** Tài xế: lọc theo tình trạng, xem nhanh và điều kiện nhận chuyến. */
import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { driversApi } from "./fixtures/fleetApi";

test("danh sách tài xế: tab có số người, xem nhanh người quá hạn bằng lái thì nút xếp chuyến bị khóa", async ({ page }) => {
  const calls = await openApp(page, "/drivers", { api: driversApi() });

  await expect(page.getByRole("tab", { name: "Đang chạy 2" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Tất cả 6" })).toBeVisible();
  await page.getByRole("tab", { name: "Hết ca 1" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  expect(calls.some((call) => call.startsWith("GET /api/drivers?") && call.includes("availability=OFF_DUTY"))).toBe(true);

  await page.getByText("51C-290.45").click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Bằng lái đã quá hạn 4 ngày")).toBeVisible();
  await expect(drawer.getByRole("button", { name: /^Xếp chuyến/ })).toBeDisabled();
});

test("tài xế đang chạy thì nút đổi thành theo dõi chuyến; điện thoại không cuộn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, "/drivers", { api: driversApi() });

  await page.getByText("0903 555 218").click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Theo dõi chuyến" })).toHaveAttribute("href", /live-tracking\?truck=/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
