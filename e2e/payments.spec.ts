import { expect, test } from "@playwright/test";

import { openApp, uuid } from "./fixtures/appApi";
import { customers } from "./fixtures/customersApi";
import { invoicesApi } from "./fixtures/invoicesApi";

const payer = () => ({ ...customers()[2], id: uuid(9185), addressZipCode: "75000" });

test("thanh toán: ghi phiếu thu cho hóa đơn còn nợ rồi xem lại phiếu", async ({ page }) => {
  await openApp(page, `/payments/create?invoiceId=${uuid(7085)}`, { api: invoicesApi({ "GET /api/customers/:id": payer }) });
  await expect(page.getByLabel("Số tiền khách trả")).toHaveValue("5.960.000");
  await expect(page.getByText(/Lấy từ hồ sơ khách hàng: QL13/)).toBeVisible();

  const request = page.waitForRequest((sent) => sent.method() === "POST" && sent.url().endsWith("/api/payments"));
  await page.getByRole("button", { name: "Ghi phiếu thu" }).click();
  expect((await request).postDataJSON()).toMatchObject({ amountAmount: 5_960_000, invoiceId: uuid(7085), status: "PENDING" });
  await expect(page).toHaveURL(/\/payments\?view=/);
});

test("thanh toán: hủy phiếu đang chờ có ghi lý do", async ({ page }) => {
  const calls = await openApp(page, "/payments", { api: invoicesApi() });
  await expect(page.getByText("26.320.000")).toBeVisible();
  await page.getByText("Thu tiền mặt tại kho").click();
  await page.getByRole("dialog").getByRole("button", { name: "Hủy phiếu" }).click();
  await page.getByLabel("Lý do hủy").fill("Ghi nhầm hóa đơn");
  await page.getByRole("dialog", { name: /Hủy phiếu thu/ }).getByRole("button", { name: "Hủy phiếu" }).click();
  await expect(page.getByLabel("Lý do hủy")).toBeHidden();
  expect(calls.filter((call) => call.startsWith("POST") && call.includes("/cancel?reason="))).toHaveLength(1);
});
