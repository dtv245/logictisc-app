import { expect, test, type Page } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { settlementId, settlementsApi } from "./fixtures/settlementsApi";

const confirm = async (page: Page, name: string) => {
  await page.getByRole("button", { name }).click();
  await page.getByRole("dialog").getByRole("button", { name }).click();
};

test("quyết toán: trả chuyến lệch km về kiểm tra, kiểm tra xong thì gửi duyệt, duyệt rồi khóa", async ({ page }) => {
  await openApp(page, "/settlements", { api: settlementsApi() });
  await page.getByRole("link", { name: "Nguyễn Văn An" }).click();
  await expect(page.getByText("Chuyến 301 chạy nhiều hơn kế hoạch 39 km (10%)")).toBeVisible();

  await page.getByRole("button", { name: "Ghi cần kiểm tra" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Trả về bước kiểm tra" }).click();
  await expect(page.getByText("Cần kiểm tra trước khi gửi duyệt")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gửi duyệt" })).toBeDisabled();

  await page.getByRole("button", { name: "Đã kiểm tra xong" }).click();
  await confirm(page, "Gửi duyệt");
  await expect(page.getByRole("dialog")).toBeHidden();
  await confirm(page, "Duyệt");
  await expect(page.getByRole("dialog")).toBeHidden();
  await confirm(page, "Khóa, chuyển bảng lương");
  await expect(page.getByText("Đã khóa. Cần sửa thì tạo bản điều chỉnh.")).toBeVisible();
});

test("quyết toán: lọc theo trạng thái trên địa chỉ trang và tính quyết toán mới", async ({ page }) => {
  const calls = await openApp(page, "/settlements", { api: settlementsApi() });
  await page.getByRole("tab", { name: "Chờ duyệt" }).click();
  await expect(page.getByRole("link", { name: "Trần Quốc Bảo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nguyễn Văn An" })).toBeHidden();
  expect(calls.some((call) => call.startsWith("GET /api/driver-settlements?") && call.includes("status=IN_REVIEW"))).toBe(true);

  await page.getByRole("button", { name: "Tính quyết toán" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tài xế").click();
  await page.locator(".ant-select-dropdown:visible").getByText("Nguyễn Văn An").click();
  await dialog.getByLabel("Kỳ lương").click();
  await page.locator(".ant-select-dropdown:visible").getByText("01/12/2026 đến 15/12/2026").click();
  await dialog.getByRole("button", { name: "Tính công" }).click();
  await expect(page).toHaveURL(new RegExp(`/settlements/${settlementId(1)}$`));
});

test("quyết toán: bảng in nằm ngoài khung app, không có menu", async ({ page }) => {
  await openApp(page, `/settlements/${settlementId(1)}`, { api: settlementsApi() });
  await page.getByRole("link", { name: "In bảng cho tài xế ký" }).click();
  await expect(page.getByRole("heading", { name: "BẢNG CÔNG TÀI XẾ" })).toBeVisible();
  await expect(page.getByRole("button", { name: "In hoặc lưu PDF" })).toBeEnabled();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "In hoặc lưu PDF" })).toBeHidden();
});
