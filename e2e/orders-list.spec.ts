import { expect, test } from "@playwright/test";

import { openOrders } from "./fixtures/ordersApi";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";

const row = (number: number) => ({ name: new RegExp(`^${number}`) });

test("/loads là trang danh sách, có tab trạng thái và mỗi đơn một bước tiếp theo", async ({ page }) => {
  const calls = await openOrders(page, "/loads");

  await expect(page.getByRole("heading", { name: "Đơn hàng" })).toBeVisible();
  await expect(page).toHaveURL(/\/loads(\?|$)/u);
  await expectNoRawTranslationKeys(page);
  await expect(page.getByRole("row", row(1024))).toContainText("4.000 kg");
  await expect(page.getByRole("row", row(1026)).getByText("Thiếu thông tin")).toBeVisible();
  await expect(page.getByRole("link", { name: "Điều phối: đơn 1024" })).toBeVisible();
  // Cả trang chỉ hỏi thông tin thiếu một lượt.
  expect(calls.filter((call) => call.includes("/api/ai/loads/overview"))).toHaveLength(1);

  await page.getByRole("tab", { name: "Đã giao" }).click();
  await expect(page.getByRole("row", row(1024))).toBeHidden();
  await expect(page.getByRole("row", row(1022))).toBeVisible();
  expect(calls.some((call) => call.startsWith("GET /api/loads?") && call.includes("status=DELIVERED"))).toBe(true);
});

test("bước tiếp theo và nút tạo đơn dẫn tới đúng màn", async ({ page }) => {
  await openOrders(page, "/loads");
  await page.getByRole("link", { name: "Điều phối: đơn 1024" }).click();
  await expect(page).toHaveURL(/\/tms\/dispatch\?.*shipment=/u);

  await page.goBack();
  await page.getByRole("link", { name: "Tạo đơn hàng" }).click();
  await expect(page).toHaveURL(/\/loads\/create$/u);
});

test("ngăn xem nhanh nằm trên địa chỉ trang, mở và đóng được bằng bàn phím", async ({ page }) => {
  await openOrders(page, "/loads");
  const number = page.getByRole("link", { name: "1024", exact: true });
  await number.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).toHaveURL(/view=/u);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(number).toBeFocused();
});

test("lỗi tải thì có nút thử lại; người không có quyền thì gặp trang 403", async ({ page }) => {
  await openOrders(page, "/loads", { failures: { "/api/loads": 500 } });
  await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();

  await openOrders(page, "/loads", { roles: ["PAYROLL"] });
  await expect(page.getByText("403").first()).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});
