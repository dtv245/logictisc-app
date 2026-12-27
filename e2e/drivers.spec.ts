/** Tài xế: lọc theo tình trạng, xem nhanh và điều kiện nhận chuyến. */
import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { AN, driverProfileApi } from "./fixtures/driverProfileApi";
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

test("hồ sơ tài xế: sửa bằng lái gửi lại ảnh và không ghi đè số bằng đã che", async ({ page }) => {
  let sent: Record<string, unknown> = {};
  await openApp(page, `/drivers/${AN}?tab=papers`, {
    api: driverProfileApi({ "PUT /api/drivers/:id/licenses/:recordId": ({ body }) => (sent = body) }),
  });

  await page.getByRole("button", { name: "Việc khác: Bằng lái hạng C" }).click();
  await page.getByRole("menuitem", { name: "Sửa" }).click();
  await page.getByLabel("Hạng bằng").fill("CE");
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(sent).toMatchObject({ active: true, licenseClass: "CE", licenseNumber: null });
  expect(sent.expiryDate).toMatch(/T00:00:00\+07:00$/);
});

test("hồ sơ tài xế: tab nằm trong địa chỉ, phần lỗi không kéo theo cả trang", async ({ page }) => {
  await openApp(page, `/drivers/${AN}`, {
    api: driverProfileApi({ "GET /api/drivers/:id/violations": { __failure: { code: "INTERNAL_ERROR", message: "", status: 500 } } }),
  });

  await expect(page.getByText("Đạt 4/5")).toBeVisible();
  await page.getByRole("tab", { name: "Vi phạm và tai nạn" }).click();
  await expect(page).toHaveURL(/tab=safety/);
  await expect(page.getByRole("button", { name: "Thử lại" })).toHaveCount(1);
  await expect(page.getByText("Va quẹt khi lùi")).toBeVisible();
});

test("người làm lương mở hồ sơ nhân sự, không gọi phần không được xem", async ({ page }) => {
  const calls = await openApp(page, `/driver-profiles/${AN}`, { api: driverProfileApi(), roles: ["PAYROLL"] });

  await expect(page.getByTestId("driver-hr-page")).toBeVisible();
  await expect(page.getByText("Vietcombank, Thủ Đức")).toBeVisible();
  expect(calls.some((call) => /licenses|health-checks|sensitive|operational-status/.test(call))).toBe(false);
});

test("hồ sơ tài xế trên điện thoại không cuộn ngang ở tab nào", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, `/drivers/${AN}`, { api: driverProfileApi() });
  for (const tab of ["personal", "papers", "trips", "attendance", "safety", "payroll"]) {
    await page.goto(`/drivers/${AN}?tab=${tab}`);
    await expect(page.getByTestId("driver-profile-page")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), tab).toBeLessThanOrEqual(0);
  }
});
