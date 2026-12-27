/** Xe: lọc theo tình trạng, xem nhanh, mở hồ sơ và sửa xe. */
import { expect, test } from "@playwright/test";

import { openApp, uuid } from "./fixtures/appApi";
import { trucks, trucksApi } from "./fixtures/fleetApi";

test("danh sách xe: lọc, xem nhanh xe đang ngừng chạy rồi mở hồ sơ", async ({ page }) => {
  const calls = await openApp(page, "/trucks", { api: trucksApi() });

  await expect(page.getByText("Cách Bãi xe Sóng Thần 19 km")).toBeVisible();
  await page.getByRole("tab", { name: "Ngừng chạy" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  expect(calls.some((call) => call.startsWith("GET /api/trucks?") && call.includes("status=OUT_OF_SERVICE"))).toBe(true);

  // Biển số là link sang hồ sơ; bấm chỗ khác trên dòng thì mở ngăn xem nhanh.
  await page.getByText("Thùng kín 10 tấn").click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/^Đăng kiểm hết hạn /)).toBeVisible();
  await expect(drawer.getByText("Gần Bãi xe Sóng Thần")).toBeVisible();
  await drawer.getByRole("link", { name: "Mở hồ sơ xe" }).click();
  await expect(page).toHaveURL(new RegExp(`/trucks/show/${uuid(6)}$`));
  await expect(page.getByRole("heading", { name: "51C-290.45" })).toBeVisible();
});

test("sửa xe: đổi tình trạng, gửi đủ các trường còn lại và về hồ sơ", async ({ page }) => {
  const rows = trucks();
  let sent: Record<string, unknown> = {};
  await openApp(page, `/trucks/edit/${uuid(6)}`, {
    api: {
      ...trucksApi(rows),
      "PUT /api/trucks/:id": ({ body }) => {
        sent = body;
        return Object.assign(rows[5], body);
      },
    },
  });

  await expect(page.getByRole("heading", { name: "Sửa xe 51C-290.45" })).toBeVisible();
  await page.getByLabel("Tình trạng").press("ArrowDown");
  await page.getByTitle("Sẵn sàng").click();
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();

  await expect(page).toHaveURL(new RegExp(`/trucks/show/${uuid(6)}$`));
  expect(sent).toMatchObject({ licensePlate: "51C-290.45", make: "Hino", number: "51C-290.45", status: "AVAILABLE", vehicleCapacity: 10_000 });
});

test("xe trên điện thoại: danh sách, hồ sơ và form không cuộn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, "/trucks", { api: trucksApi() });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  await expect(page.getByText("51C-290.45")).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
  for (const address of [`/trucks/show/${uuid(6)}`, `/trucks/edit/${uuid(6)}`]) {
    await page.goto(address);
    await expect(page.getByRole("heading", { name: /51C-290\.45/ })).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
  }
});
