import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";

const FLAGS = ["larkSettings"];

test("kết nối Lark: cờ tắt thì không có trong menu và địa chỉ ra trang 404", async ({ page }) => {
  await openApp(page, "/settings/lark");
  await expect(page.getByText("404")).toBeVisible();
  await page.goto("/settings");
  await page.getByRole("menuitem", { name: "Cài đặt" }).click();
  await expect(page.getByRole("menuitem", { name: "Giao diện và ngôn ngữ" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Kết nối Lark" })).toHaveCount(0);
});

test("kết nối Lark: bật cờ khi chưa có API thì màn báo chưa kết nối và không gọi API Lark", async ({ page }) => {
  const calls = await openApp(page, "/settings/lark", { flags: FLAGS });
  await expect(page.getByText("Màn này chưa kết nối với máy chủ")).toBeVisible();
  await page.getByRole("menuitem", { name: "Cài đặt" }).click();
  await expect(page.getByRole("menuitem", { name: "Kết nối Lark" })).toBeVisible();
  expect(calls.filter((call) => /lark/i.test(call))).toEqual([]);
});

test("kết nối Lark: điều phối viên không được vào", async ({ page }) => {
  await openApp(page, "/settings/lark", { flags: FLAGS, roles: ["DISPATCHER"], samples: true });
  await expect(page.getByText("Không có quyền truy cập")).toBeVisible();
});

test("kết nối Lark: đổi nơi nhận tin và xử lý dòng xung đột trên dữ liệu mẫu", async ({ page }) => {
  await openApp(page, "/settings/lark", { flags: FLAGS, samples: true });
  const box = page.getByRole("checkbox", { name: "Gửi vào nhóm: Đã giao xong" });
  await box.click();
  await expect(box).toBeChecked();
  await page.getByText("1 dòng xung đột").click();
  await page.getByRole("button", { name: "Giữ bản trong app" }).click();
  await expect(page.getByText("1 dòng xung đột")).toHaveCount(0);
});
