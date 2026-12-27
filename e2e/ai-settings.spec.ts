import { expect, test } from "@playwright/test";

import { aiSettingsApi } from "./fixtures/aiSettingsApi";
import { openApp } from "./fixtures/appApi";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";

test("cài đặt AI: chỉ xem, đọc đúng ba API và không gửi lệnh ghi nào", async ({ page }) => {
  const calls = await openApp(page, "/settings/ai", { api: aiSettingsApi() });

  await expect(page.getByText("Đang dùng Groq")).toBeVisible();
  await expect(page.getByRole("button", { name: /lưu/i })).toHaveCount(0);
  for (const [tab, text] of [
    ["Cách chấm điểm", "Công thức chấm điểm xe"],
    ["Thông tin bắt buộc", "App kiểm tra những gì trên mỗi đơn"],
    ["Nhật ký", "Đơn 48291"],
  ]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await expect(page.getByText(text).first()).toBeVisible();
    await expectNoRawTranslationKeys(page);
  }
  await page.getByRole("button", { name: "Kiểm tra thông tin thiếu" }).click();
  await expect(page.getByText("Còn thiếu 2 mục, mới thêm 1, đã bổ sung 0")).toBeVisible();
  expect(calls.filter((call) => !call.startsWith("GET "))).toEqual([]);
});

test("cài đặt AI: điều phối viên không thấy trong menu và mở thẳng địa chỉ thì bị chặn", async ({ page }) => {
  const calls = await openApp(page, "/settings/ai", { api: aiSettingsApi(), roles: ["DISPATCHER"] });

  await expect(page.getByText("Không có quyền truy cập")).toBeVisible();
  await expect(page.getByRole("menuitem", { exact: true, name: "AI" })).toHaveCount(0);
  expect(calls.filter((call) => /\/api\/ai\/(config|features|runs)/.test(call))).toEqual([]);
});
