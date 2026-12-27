/** Màn Khách hàng: danh sách, trang khách và form. */
import { expect, test } from "@playwright/test";

import { failure, openApp } from "./fixtures/appApi";
import { customersApi, MINH_PHAT } from "./fixtures/customersApi";

test("khách hàng: xem nhanh, mở trang khách rồi sang danh sách đơn đã lọc theo khách", async ({ page }) => {
  const calls = await openApp(page, "/customers", { api: customersApi() });

  await page.getByRole("row", { name: /Minh Phát/ }).getByText("Lê Thu Hà").click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/^Có 1 hóa đơn quá hạn trả/)).toBeVisible();
  await expect(drawer.getByRole("link", { name: "1023" })).toBeVisible();
  await drawer.getByRole("link", { name: "Mở trang khách" }).click();

  await expect(page.getByRole("heading", { level: 2, name: "Minh Phát" })).toBeVisible();
  await expect(page.getByText("4.200.000", { exact: false }).first()).toBeVisible();
  await page.getByRole("link", { name: "Xem cả 5 đơn" }).click();
  await expect(page).toHaveURL(/\/loads\?/);
  await expect.poll(() => calls.some((call) => call.includes("/api/loads?") && call.includes(`customerId=${MINH_PHAT}`))).toBe(true);
});

test("khách hàng: tạo đơn từ trang khách thì chọn sẵn khách", async ({ page }) => {
  await openApp(page, `/customers/show/${MINH_PHAT}`, { api: customersApi() });
  await page.getByRole("link", { name: "Tạo đơn cho khách" }).click();
  await expect(page).toHaveURL(new RegExp(`/loads/create\\?customerId=${MINH_PHAT}`));
  await expect(page.getByTitle("Minh Phát")).toBeVisible();
});

test("sửa khách hàng: trùng mã thì báo ngay dưới ô mã, sửa lại thì lưu đủ thông tin cũ", async ({ page }) => {
  let sent: Record<string, unknown> = {};
  await openApp(page, `/customers/edit/${MINH_PHAT}`, {
    api: customersApi({
      "PUT /api/customers/:id": ({ body, params }) => {
        sent = body;
        return body.code === "TANLONG"
          ? failure(409, "CUSTOMER_CODE_TAKEN", "Another customer already uses code TANLONG")
          : { ...body, id: params.id };
      },
    }),
  });

  await page.getByLabel("Mã khách").fill("tanlong");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Mã khách này đã có người dùng.")).toBeVisible();

  await page.getByLabel("Mã khách").fill("minhphat2");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page).toHaveURL(new RegExp(`/customers/show/${MINH_PHAT}`));
  expect(sent).toMatchObject({
    code: "MINHPHAT2", contactName: "Lê Thu Hà", contactPhone: "0909 123 456", notes: "Gọi kho trước 30 phút", paymentTermsDays: 30, status: "ACTIVE",
  });
});

test("khách hàng trên điện thoại không cuộn ngang cả trang", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await openApp(page, `/customers/show/${MINH_PHAT}`, { api: customersApi() });
  await expect(page.getByText("Địa điểm hay dùng")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
