import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { documentsApi, TRUCK_PAPER } from "./fixtures/documentsApi";

test("tài liệu: lọc theo loại và xe, mở ngăn xem rồi sang hồ sơ gốc", async ({ page }) => {
  const calls = await openApp(page, "/documents", { api: documentsApi() });
  await expect(page.getByRole("link", { exact: true, name: "51C-290.45" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Tải tệp lên|Tải về/ })).toHaveCount(0);

  await page.getByRole("tab", { name: "Giấy tờ xe" }).click();
  await expect(page.getByRole("link", { name: "POD-giao-hang.jpg" })).toBeHidden();
  expect(calls.some((call) => call.includes("/api/documents?") && call.includes("type=inspection"))).toBe(true);

  await page.getByRole("combobox", { name: "Xe" }).click();
  await page.getByTitle("51C-290.45").click();
  await expect.poll(() => calls.some((call) => call.includes("truckId="))).toBe(true);

  await page.getByRole("link", { name: "Dang-kiem-51C-290.45.jpg" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Mở hồ sơ xe" }).click();
  await expect(page).toHaveURL(/\/trucks\/show\//);
});

test("tài liệu: xóa phải xác nhận, POD thì không có nút xóa", async ({ page }) => {
  const calls = await openApp(page, "/documents", { api: documentsApi() });
  await page.getByRole("link", { name: "POD-giao-hang.jpg" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Vũ Thị Hạnh")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Xóa" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  await page.getByRole("link", { name: "Dang-kiem-51C-290.45.jpg" }).click();
  await drawer.getByRole("button", { name: "Xóa" }).click();
  expect(calls.some((call) => call.startsWith("DELETE"))).toBe(false);
  await page.getByRole("tooltip").getByRole("button", { name: "Xác nhận" }).click();
  await expect(drawer).toBeHidden();
  expect(calls).toContain(`DELETE /api/documents/${TRUCK_PAPER}`);
});
