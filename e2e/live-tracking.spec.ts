import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { fakeRoads, reorderApi, reorderTruck, type ReorderCalls } from "./fixtures/reorderApi";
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

test("đổi thứ tự điểm dừng: xem trước và sau, áp dụng rồi hoàn tác", async ({ page }) => {
  const calls: ReorderCalls = { orders: [], previews: [] };
  await fakeRoads(page);
  await openApp(page, `${address}?truck=${reorderTruck}`, { api: reorderApi(calls) });

  const card = page.getByTestId("stop-reorder");
  await expect(card).toContainText("Đưa “Giao hàng, Bến Lức” lên trước “Giao hàng, Tân An”. Xe tới điểm cuối sớm hơn 36 phút.");
  await expect(card).toContainText("Chưa kiểm tra giờ cấm tải trên đường đi.");
  expect(calls.orders).toEqual([]);

  await card.getByRole("button", { name: "Áp dụng thứ tự này" }).click();
  await expect(card).toContainText("Đã đổi thứ tự lúc 10:00");
  await expect(card).toContainText("App chưa tự báo cho tài xế.");
  await expect(card.getByRole("link", { name: "Gọi tài xế" })).toHaveAttribute("href", /^tel:/);
  expect(calls.orders).toEqual([{ expectedVersion: 3, stopIds: ["bienHoa", "benLuc", "tanAn", "myTho"] }]);

  await card.getByRole("button", { name: "Hoàn tác" }).click();
  await expect(card).toBeHidden();
  expect(calls.orders[1]).toEqual({ expectedVersion: 4, stopIds: ["bienHoa", "tanAn", "benLuc", "myTho"] });
  expect(calls.previews).toHaveLength(1);
});

test("đổi thứ tự điểm dừng trên điện thoại: xe đã tới điểm thì nói rõ, thẻ không tràn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeRoads(page);
  await openApp(page, `${address}?truck=${reorderTruck}`, {
    api: reorderApi(undefined, { refuse: { code: "LOCKED_STOP_MOVED", status: 409 } }),
  });

  const apply = page.getByRole("button", { name: "Áp dụng thứ tự này" });
  await expect(apply).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await apply.click();
  await expect(page.getByText("Xe đã tới một điểm trong chuyến")).toBeVisible();
  await expect(page.getByTestId("stop-reorder")).toBeHidden();
});
