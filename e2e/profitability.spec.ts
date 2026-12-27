import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { dispatchApi } from "./fixtures/dispatchApi";
import { profitApi } from "./fixtures/profitApi";

test("lợi nhuận: xem vì sao đơn lỗ rồi tìm đơn chiều về ở Điều phối", async ({ page }) => {
  await openApp(page, "/finance/profitability", { api: { ...dispatchApi(), ...profitApi() } });
  await expect(page.getByText("1 trên 4")).toBeVisible();

  await page.getByRole("link", { name: "1022" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Tiền dầu chiếm 63% tiền thu, các đơn khác trong bảng từ 28% đến 34%.")).toBeVisible();
  await drawer.getByRole("link", { name: "Tìm đơn chiều về" }).click();

  // Chưa có đơn nào lấy hàng ở Tây Ninh; bỏ điều kiện lọc thì thấy lại các đơn chờ xe.
  const orders = page.getByTestId("dispatch-orders");
  await expect(orders.getByText("Chưa thấy đơn chờ xe nào lấy hàng ở Tây Ninh")).toBeVisible();
  await orders.getByRole("button", { name: "Xem mọi đơn chờ xe" }).click();
  await expect(page).toHaveURL(/\/tms\/dispatch$/);
  await expect(orders.getByText("3 đơn")).toBeVisible();
});

test("lợi nhuận: theo xe và theo tuyến giữ tab trên địa chỉ trang", async ({ page }) => {
  await openApp(page, "/finance/profitability", { api: profitApi() });
  await page.getByRole("tab", { name: "Theo xe" }).click();
  await expect(page.getByRole("link", { name: "51D-117.03" })).toBeVisible();
  await page.getByRole("tab", { name: /Theo tuyến/ }).click();
  await expect(page).toHaveURL(/tab=lanes/);
  await expect(page.getByText("TP.HCM đến Tây Ninh")).toBeVisible();
});
