/** Chấm công cả đội: ghi giờ ra cho ca quên chấm, xem theo tuần và tháng, tải Excel. */
import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { attendanceApi } from "./fixtures/attendanceApi";

const ATTENDANCE = "/drivers/attendance";

test("ghi giờ ra theo chuyến cuối thì cảnh báo mất, ca cũ bị hủy đúng một lần", async ({ page }) => {
  const calls = await openApp(page, ATTENDANCE, { api: attendanceApi() });

  await expect(page.getByText(/Trần Quốc Bảo, .*vào ca 07:05, không có giờ ra\. Chuyến 306 kết thúc 16:40\./)).toBeVisible();
  await page.getByRole("button", { name: "Ghi giờ ra 16:40" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Lưu" }).click();

  await expect(page.getByText("Đã lưu ca làm.")).toBeVisible();
  await expect(page.getByText("Cần sửa trước khi tính lương")).toBeHidden();
  expect(calls.filter((call) => call.startsWith("POST") && call.endsWith("/void"))).toHaveLength(1);
  expect(calls.filter((call) => call.startsWith("POST") && call.endsWith("/shifts"))).toHaveLength(1);
});

test("ca mới bị từ chối thì cửa sổ vẫn mở và nói rõ ca cũ đã hủy", async ({ page }) => {
  const calls = await openApp(page, ATTENDANCE, { api: attendanceApi({ refuseCreate: 1 }) });
  await page.getByRole("button", { name: "Ghi giờ ra 16:40" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Lưu" }).click();
  await expect(dialog.getByText(/Ca cũ đã hủy nhưng ca có giờ ra mới chưa ghi được/)).toBeVisible();

  await dialog.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByText("Đã lưu ca làm.")).toBeVisible();
  expect(calls.filter((call) => call.endsWith("/void"))).toHaveLength(1);
});

test("chuyển sang tháng, về tuần trước và tải tệp Excel", async ({ page }) => {
  await openApp(page, ATTENDANCE, { api: attendanceApi() });
  await page.getByText("Tháng này").click();
  await expect(page.getByRole("columnheader", { name: "Ca chưa có giờ ra" })).toBeVisible();
  await expect(page).toHaveURL(/unit=month/);

  await page.getByText("Tuần này").click();
  await page.getByRole("button", { name: "Tuần trước" }).click();
  await expect(page).toHaveURL(/unit=week/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất Excel" }).click();
  expect((await download).suggestedFilename()).toMatch(/^cham-cong_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.xlsx$/);
});

test("điện thoại không cuộn ngang cả trang; nhân viên lương chỉ xem", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, ATTENDANCE, { api: attendanceApi(), roles: ["PAYROLL"] });
  await expect(page.getByRole("link", { name: "Trần Quốc Bảo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm ca làm" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Ghi giờ ra/ })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
