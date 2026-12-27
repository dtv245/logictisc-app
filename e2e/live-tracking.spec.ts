import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { tripId, tripsApi } from "./fixtures/tripsApi";

const address = "/tms/live-tracking";

test("bản đồ xe: xe trễ đứng đầu, bấm vào thì thấy giờ đến và mở được chuyến", async ({ page }) => {
  const calls = await openApp(page, address, { api: tripsApi() });
  const list = page.getByRole("list", { name: "Danh sách xe" });

  await expect(list.getByRole("button").first()).toContainText("Trễ 35 phút");
  await expect(list.getByRole("button").first()).toContainText("51D-117.03");
  await expect(page.getByText("Tất cả 7")).toBeVisible();

  await list.getByRole("button", { name: /51D-117\.03/ }).click();
  await expect(page).toHaveURL(/truck=/);
  const card = page.getByRole("region", { name: "51D-117.03" });
  await expect(card.getByText("Đang trên đường")).toBeVisible();
  await expect(card.getByText("2.600 trên 5.000 kg")).toBeVisible();

  await card.getByRole("link", { name: "Mở chuyến" }).click();
  await expect(page).toHaveURL(new RegExp(`/trips/show/${tripId(310)}`));
  expect(calls.filter((call) => !call.startsWith("GET"))).toEqual([]);
});

test("bản đồ xe trên điện thoại: bản đồ nằm trên, thẻ xe hiện ngay sau khi chọn, không cuộn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, address, { api: tripsApi() });

  await page.getByRole("list", { name: "Danh sách xe" }).getByRole("button", { name: /60C-118\.09/ }).click();
  await expect(page.getByRole("region", { name: "60C-118.09" })).toBeInViewport();
  const map = await page.getByTestId("live-tracking-map").boundingBox();
  const list = await page.getByTestId("live-tracking-list").boundingBox();
  expect(map!.y).toBeLessThan(list!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
