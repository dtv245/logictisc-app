import { expect, test } from "@playwright/test";

// Chỉ thấy được trên trình duyệt: Vitest nạp gói ngôn ngữ theo cách khác Vite.
test("chữ do Ant Design tự sinh theo ngôn ngữ đang chọn", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-fixture.html?route=/trips");
  await expect(page.getByText("10 / trang")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("10 / page")).toHaveCount(0);
});
