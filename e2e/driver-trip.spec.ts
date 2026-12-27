import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";
import { isMapboxTokenMissing } from "./fixtures/mapboxToken";

const FLAGS = ["driverTripLink"];
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const DRIVER = { flags: FLAGS, samples: true, signedOut: true };

test.use({ viewport: { height: 844, width: 390 } });

test("trang tài xế: cờ tắt thì địa chỉ ra trang 404", async ({ page }) => {
  await openApp(page, "/t/new", { samples: true, signedOut: true });
  await expect(page.getByText("404")).toBeVisible();
});

test("trang tài xế: chưa có API thì báo chưa kết nối, không cần đăng nhập và không gọi API nào", async ({ page }) => {
  const calls = await openApp(page, "/t/new", { flags: FLAGS, signedOut: true });
  await expect(page.getByText("Chưa kết nối")).toBeVisible();
  await expect(page).toHaveURL(/\/t\/new$/);
  expect(calls).toEqual([]);
});

test("chuyến hôm nay: mất sóng vẫn nhận chuyến được, có mạng thì tự gửi", async ({ context, page }) => {
  await openApp(page, "/t/new", DRIVER);
  await expect(page.getByText("CX-0312, Dĩ An đến Cần Thơ")).toBeVisible();
  await expectNoRawTranslationKeys(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Nhận chuyến" }).click();
  await expect(page.getByRole("link", { name: "Đi đến điểm 1, còn 12 km" })).toBeVisible();
  await expect(page.getByText(/1 việc chưa tới văn phòng/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/1 việc chưa tới văn phòng/)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("điểm dừng: đứng xa thì hỏi lại, rồi đi hết các bước dỡ hàng và gửi biên bản", async ({ context, page }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 10.05, longitude: 105.8 });
  await openApp(page, "/t/on-the-way", DRIVER);
  await page.getByRole("link", { name: "Đi đến điểm 4, còn 12 km" }).click();
  await page.getByRole("button", { name: "Đã đến nơi" }).click();
  await expect(page.getByRole("dialog", { name: "Bạn còn cách Kho Cái Răng 7,8 km" })).toBeVisible();
  await page.getByRole("button", { name: "Vẫn ghi đã đến" }).click();
  await page.getByRole("button", { name: "Bắt đầu dỡ hàng" }).click();
  await page.getByRole("button", { name: "Đã dỡ đủ 5 kiện" }).click();
  await context.setGeolocation({ latitude: 9.985, longitude: 105.773 });
  await expect(page.getByRole("button", { name: "Chụp biên bản giao hàng" })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ buffer: PIXEL, mimeType: "image/png", name: "bien-ban.png" });
  await expect(page.getByText("Chụp tại Kho Cái Răng, 10:00")).toBeVisible();
  await expectNoRawTranslationKeys(page);

  await page.getByLabel("Người ký nhận").fill("Nguyễn Đăng Khoa");
  await page.getByRole("button", { name: "Gửi và đi điểm tiếp theo" }).click();
  await expect(page.getByRole("link", { name: "Đi đến điểm 5, còn 12 km" })).toBeVisible();
  // Bản đồ dùng lại từ màn trước vẫn phải vẽ đủ hai đầu tuyến; không có khóa thì phải nói rõ thay vì để trống.
  await expect(
    isMapboxTokenMissing ? page.getByText("Chưa có khóa bản đồ Mapbox") : page.getByRole("group", { name: "Xong 20:15" }),
  ).toBeAttached();
});

test("báo sự cố: đủ hai câu trả lời thì gửi, thấy văn phòng xử lý rồi chạy tiếp", async ({ page }) => {
  await openApp(page, "/t/on-the-way/incident", DRIVER);
  await page.getByText("Xe hỏng").click();
  await page.locator("#canDrive").getByText("Không").click();
  await page.locator("#hasInjury").getByText("Có").click();
  await expect(page.getByRole("link", { name: "Gọi cấp cứu 115" })).toBeVisible();
  await page.locator("#hasInjury").getByText("Không").click();
  await expect(page.getByRole("link", { name: "Gọi cấp cứu 115" })).toHaveCount(0);
  await expectNoRawTranslationKeys(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Gửi cho điều phối viên" }).click();
  await expect(page.getByText("Văn phòng đã nhận")).toBeVisible();
  await expectNoRawTranslationKeys(page);
  await page.getByRole("button", { name: "Sửa xong, chạy tiếp" }).click();
  await expect(page.getByText("Điểm 4 trên 5, giao hàng")).toBeVisible();
});
