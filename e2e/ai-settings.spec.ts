import { expect, test } from "@playwright/test";

import { aiProviderApi, aiSettingsApi } from "./fixtures/aiSettingsApi";
import { openApp } from "./fixtures/appApi";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";

test("cài đặt AI: máy chủ chưa cho chọn dịch vụ thì chỉ xem và không gửi lệnh ghi nào", async ({ page }) => {
  const calls = await openApp(page, "/settings/ai", { api: aiSettingsApi() });

  await expect(page.getByText("Đang dùng Groq", { exact: true })).toBeVisible();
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

test("cài đặt AI: nhập khóa Gemini, kiểm tra, lưu rồi xóa khóa", async ({ page }) => {
  const calls = await openApp(page, "/settings/ai", { api: { ...aiSettingsApi(), ...aiProviderApi() } });
  const key = page.getByLabel("Khóa API", { exact: true });
  const check = page.getByRole("button", { name: "Kiểm tra kết nối" });

  await page.getByRole("radio", { name: /Google Gemini/ }).check();
  await expect(check).toBeDisabled();
  await key.fill("khoa-gia-bi-sai-de-thu-0001");
  await check.click();
  await expect(page.getByText("Google Gemini không nhận khóa này. Xem lại khóa rồi dán lại.")).toBeVisible();

  await key.fill("khoa-gia-dung-de-thu-9xQ2");
  await check.click();
  await expect(page.getByText("Chưa lưu. Bấm Lưu để bắt đầu dùng.")).toBeVisible();
  await page.getByRole("combobox", { name: "Mô hình" }).click();
  await page.getByTitle("gemini-3.8-flash").click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();

  await expect(page.getByText("Google Gemini nhận khóa này và có mô hình gemini-3.8-flash.")).toBeVisible();
  await expect(page.getByText("Đang dùng Gemini", { exact: true })).toBeVisible();
  await expect(key).toHaveValue("");
  await expect(page.getByText(/Đã lưu khóa kết thúc bằng 9xQ2, để trống/)).toBeVisible();
  await expect(page.locator("body")).not.toContainText("khoa-gia-dung");
  await expectNoRawTranslationKeys(page);

  await page.getByRole("button", { name: "Xóa khóa Google Gemini đã lưu" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xóa khóa đã lưu" }).click();
  await expect(page.getByRole("radio", { name: /Theo máy chủ/ })).toBeChecked();
  await expect(page.getByText("Đang dùng Groq", { exact: true })).toBeVisible();
  expect(calls.filter((call) => /^(PUT|DELETE) /.test(call))).toEqual([
    "PUT /api/ai/provider", "DELETE /api/ai/provider/keys/Gemini",
  ]);
});

test("cài đặt AI: điều phối viên không thấy trong menu và mở thẳng địa chỉ thì bị chặn", async ({ page }) => {
  const calls = await openApp(page, "/settings/ai", { api: aiSettingsApi(), roles: ["DISPATCHER"] });

  await expect(page.getByText("Không có quyền truy cập")).toBeVisible();
  await expect(page.getByRole("menuitem", { exact: true, name: "AI" })).toHaveCount(0);
  expect(calls.filter((call) => /\/api\/ai\/(config|features|provider|runs)/.test(call))).toEqual([]);
});
