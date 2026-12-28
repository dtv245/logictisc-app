import { expect, test } from "@playwright/test";

import { openApp, uuid } from "./fixtures/appApi";
import { MINH_PHAT } from "./fixtures/customersApi";
import { invoicesApi } from "./fixtures/invoicesApi";

test("hóa đơn: xem ai còn nợ, mở hóa đơn quá hạn rồi sang ghi tiền về", async ({ page }) => {
  const calls = await openApp(page, "/invoices", { api: invoicesApi() });
  await expect(page.getByText("26.320.000")).toBeVisible();

  await page.getByRole("tab", { name: "Thu một phần" }).click();
  await expect(page.getByRole("link", { name: "88", exact: true })).toBeHidden();
  expect(calls.some((call) => call.includes("status=PARTIALLY_PAID"))).toBe(true);

  await page.getByRole("link", { name: "85", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Mã giao dịch FT26344881207")).toBeVisible();
  await expect(drawer.getByText("Chờ đối chiếu với ngân hàng")).toBeVisible();
  await drawer.getByRole("link", { name: "Ghi nhận tiền về" }).click();
  await expect(page).toHaveURL(new RegExp(`/payments/create\\?invoiceId=${uuid(7085)}`));
});

test("hóa đơn: xuất Excel theo đúng bộ lọc đang chọn", async ({ page }) => {
  const calls = await openApp(page, "/invoices", { api: invoicesApi() });
  await page.getByRole("tab", { name: "Đã gửi khách" }).click();
  await expect(page.getByRole("link", { name: "85", exact: true })).toBeHidden();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Xuất Excel/ }).click();
  expect((await download).suggestedFilename()).toBe("hoa-don.xlsx");
  expect(calls.some((call) => call.includes("pageSize=100") && call.includes("status=SENT"))).toBe(true);
});

test("lập hóa đơn: chọn đơn có POD của khách, đặt hạn trả rồi lưu nháp", async ({ page }) => {
  const calls = await openApp(page, `/invoices/create?customerId=${MINH_PHAT}`, { api: invoicesApi() });
  await expect(page.getByText("Đơn 1019 chưa chọn được vì chưa có POD.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Chọn đơn 1019" })).toBeDisabled();

  await page.getByRole("radio", { name: "Chọn đơn 1012" }).check();
  await expect(page.getByTestId("invoice-total")).toContainText("3.780.000");
  await page.getByRole("button", { name: "Đặt theo hạn nợ 30 ngày" }).click();
  await expect(page.getByLabel("Hạn trả")).not.toHaveValue("");

  const request = page.waitForRequest((sent) => sent.method() === "POST" && sent.url().endsWith("/api/invoices"));
  await page.getByRole("button", { name: "Lưu nháp" }).click();
  expect((await request).postDataJSON()).toMatchObject({ customerId: MINH_PHAT, loadId: uuid(1012), status: "DRAFT", totalAmount: 3_780_000 });
  await expect(page).toHaveURL(/\/invoices\?view=/);
  expect(calls.filter((call) => call.startsWith("POST"))).toHaveLength(1);
});
