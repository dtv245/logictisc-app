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
  const drawer = page.getByRole("dialog", { name: /^Đơn 1024/u });
  await expect(drawer.getByText("Đủ thông tin, đang chờ xe.")).toBeVisible();
  await expect(drawer.getByText("5 kiện")).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Điều phối đơn này" })).toHaveAttribute("href", /\/tms\/dispatch\?shipment=/u);
  await expect(page).toHaveURL(/view=/u);
  await expectNoRawTranslationKeys(page);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(number).toBeFocused();
});

test("đơn đang chạy: ngăn xem nhanh báo trễ và nút chính mở đúng chuyến", async ({ page }) => {
  await openOrders(page, "/loads");
  await page.getByRole("row", row(1021)).getByText("Nguyên xe").click();
  const drawer = page.getByRole("dialog", { name: /^Đơn 1021/u });
  await expect(drawer.getByText("Trễ giờ hẹn giao 36 phút.")).toBeVisible();
  await drawer.getByRole("link", { name: "Theo dõi chuyến" }).click();
  await expect(page).toHaveURL(/\/trips\/show\/p1/u);

  // Quay lại thì ngăn vẫn mở đúng đơn đang xem.
  await page.goBack();
  await expect(page.getByRole("dialog", { name: /^Đơn 1021/u })).toBeVisible();
});

test("lỗi tải thì có nút thử lại; người không có quyền thì gặp trang 403", async ({ page }) => {
  await openOrders(page, "/loads", { failures: { "/api/loads": 500 } });
  await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();

  await openOrders(page, "/loads", { roles: ["PAYROLL"] });
  await expect(page.getByText("403").first()).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("đơn thiếu thông tin: nhập ngay trong ngăn, lưu xong thì điều phối được", async ({ page }) => {
  const calls = await openOrders(page, "/loads");
  await page.getByRole("row", row(1026)).getByText("Điện máy Tân Long").click();
  const drawer = page.getByRole("dialog", { name: /^Đơn 1026/u });
  await expect(drawer.getByText("Còn thiếu 4 thông tin")).toBeVisible();
  await expect(drawer.getByText("Chặn", { exact: true })).toHaveCount(1);
  await expect(drawer.getByRole("link", { name: "Gọi" })).toHaveAttribute("href", "tel:0909 123 456");
  const save = drawer.getByRole("button", { name: "Lưu và kiểm tra lại" });
  await expect(save).toBeDisabled();

  await drawer.getByLabel("Hàng nặng tổng cộng bao nhiêu?").fill("1240");
  await drawer.getByLabel("Chọn giờ giao").fill("01/01/2030 12:00");
  await page.keyboard.press("Enter");
  await expectNoRawTranslationKeys(page);
  await save.click();

  await expect(drawer.getByRole("link", { name: "Điều phối đơn này" })).toBeVisible();
  await expect(drawer.getByText("1.240 kg")).toBeVisible();
  // Lưu vào đơn trước, rồi mới nhờ backend kiểm tra lại.
  const writes = calls.filter((call) => /^(PUT|POST)/u.test(call) && !call.endsWith("/overview"));
  expect(writes[0]).toMatch(/^PUT \/api\/loads\//u);
  expect(writes[1]).toBe("POST /api/ai/gaps/check");
});
