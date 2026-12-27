import { expect, test } from "@playwright/test";

import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";
import { openOrders } from "./fixtures/ordersApi";

const address = (number: number) => `/loads/show/00000000-0000-4000-8000-00000000${number}`;

test("chi tiết đơn đã giao: chứng từ, nhật ký, tiền, và nút Lập hóa đơn mở phần tài chính", async ({ page }) => {
  await openOrders(page, address(1022));

  await expect(page.getByRole("heading", { name: "Đơn 1022" })).toBeVisible();
  await expect(page.getByTestId("load-facts")).toContainText("78 km");
  await expect(page.getByTestId("load-documents-panel")).toContainText("bien-ban-1022.jpg");
  await expect(page.getByTestId("load-events")).toContainText("Giao đủ hàng, xe rời điểm giao");
  await expect(page.getByTestId("load-money")).toContainText("1.150.000");
  await expect(page.getByTestId("load-lark")).toContainText("Đã đồng bộ");
  await expect(page.getByRole("link", { name: "Sửa" })).toHaveCount(0);
  await expectNoRawTranslationKeys(page);

  await page.getByTestId("load-next-step").click();
  await expect(page.getByTestId("load-financial-panel")).toBeVisible();
  await expect(page).toHaveURL(/tab=financial/);
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/tab=/);
});

test("chi tiết đơn đang chạy: chuyến, giờ dự kiến trễ, không gỡ được khi xe đã lấy hàng", async ({ page }) => {
  await openOrders(page, address(1021));

  await expect(page.getByTestId("load-trip-row")).toContainText("Chuyến 310");
  await expect(page.getByTestId("load-delivery-eta")).toContainText("Trễ 84 phút");
  await expect(page.getByTestId("load-detach-trip")).toBeDisabled();
  await expect(page.getByTestId("load-next-step")).toHaveAttribute("href", /\/trips\/show\/p1/);
});

test("báo sự cố từ đầu trang gửi đúng một lệnh", async ({ page }) => {
  const calls = await openOrders(page, address(1021));
  await page.getByTestId("load-exception-report").click();
  await page.getByTestId("load-exception-reason").fill("Kẹt xe ở cầu Mỹ Thuận");
  await page.getByRole("dialog").getByRole("button", { name: "Báo sự cố" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(calls.filter((call) => call.startsWith("POST") && call.includes("/exceptions"))).toHaveLength(1);
});

test("kế toán xem được tiền của đơn nhưng không thấy chuyến và Lark Base", async ({ page }) => {
  const calls = await openOrders(page, address(1021), { roles: ["ACCOUNTANT"] });
  await expect(page.getByTestId("load-related")).toContainText("Bạn không có quyền xem chuyến xe.");
  await expect(page.getByTestId("load-money")).toContainText("1.150.000");
  await expect(page.getByTestId("load-lark")).toHaveCount(0);
  expect(calls.filter((call) => /\/api\/(trips|lark)/.test(call))).toEqual([]);
});

test("chi tiết đơn không cuộn ngang ở mọi bề rộng", async ({ page }) => {
  await openOrders(page, address(1026));
  await expect(page.getByRole("heading", { name: "Đơn 1026" })).toBeVisible();
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), { message: `${width}px` })
      .toBeLessThanOrEqual(0);
  }
});
