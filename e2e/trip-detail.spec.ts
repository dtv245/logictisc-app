import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { stopsOf, tripId, tripsApi } from "./fixtures/tripsApi";

const address = `/trips/show/${tripId(310)}`;

test("chi tiết chuyến: một nút cho việc kế tiếp, bấm thì ghi mốc và nút đổi sang việc sau", async ({ page }) => {
  const stops = stopsOf(tripId(310)) as Array<Record<string, unknown>>;
  const calls = await openApp(page, address, {
    api: {
      ...tripsApi(),
      "GET /api/trips/:id/stops": () => stops,
      "POST /api/trip-stops/:id/arrive": ({ params }) =>
        Object.assign(stops.find((stop) => stop.id === params.id) ?? {}, { status: "ARRIVED", arrivedAt: new Date().toISOString() }),
    },
  });

  await expect(page.getByRole("heading", { name: "Chuyến 310" })).toBeVisible();
  await expect(page.getByText("Trễ 35 phút")).toBeVisible();
  await page.getByRole("button", { name: "Đã đến điểm giao" }).click();
  await expect(page.getByRole("button", { name: "Bắt đầu dỡ" })).toBeVisible();
  expect(calls.filter((call) => call.startsWith("POST"))).toEqual(["POST /api/trip-stops/310-s2/arrive"]);
});

test("chi tiết chuyến trên điện thoại: không cuộn ngang, đầu thẻ không đè chữ", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, address, { api: tripsApi() });

  const title = page.getByText("Điểm dừng", { exact: true });
  await expect(title).toBeVisible();
  const [titleBox, buttonBox] = await Promise.all([title.boundingBox(), page.getByTestId("trip-stop-reorder-btn").boundingBox()]);
  expect(titleBox!.y + titleBox!.height).toBeLessThanOrEqual(buttonBox!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
