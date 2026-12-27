/** Màn Kho bãi: danh sách kèm bản đồ, ngăn chi tiết, thêm và sửa địa điểm. */
import { expect, test } from "@playwright/test";

import { failure, openApp } from "./fixtures/appApi";
import { SONG_THAN, terminalsApi } from "./fixtures/terminalsApi";

test("kho bãi: xem nhanh một địa điểm rồi mở trang có container", async ({ page }) => {
  await openApp(page, "/terminals", { api: terminalsApi() });
  const row = page.getByRole("row", { name: /Sóng Thần/ });
  await expect(row.getByText("1 xe")).toBeVisible();
  await row.getByText("KCN Sóng Thần 1").click();

  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("10,8405; 106,7440")).toBeVisible();
  await expect(drawer.getByRole("link", { name: "51C-290.45" })).toBeVisible();
  await drawer.getByRole("link", { name: "Mở trang địa điểm" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Sóng Thần" })).toBeVisible();
  await expect(page.getByText("MSCU1234567")).toBeVisible();
});

test("kho bãi: lọc theo loại gửi lên backend", async ({ page }) => {
  const calls = await openApp(page, "/terminals", { api: terminalsApi() });
  await page.getByRole("combobox", { name: "Loại" }).press("ArrowDown");
  await page.getByTitle("Cảng biển").click();
  await expect(page.getByRole("row", { name: /Kho Cát Lái/ })).toBeVisible();
  await expect(page.getByRole("row", { name: /Sóng Thần/ })).toHaveCount(0);
  expect(calls.some((call) => call.includes("/api/terminals?") && call.includes("type=SEA_PORT"))).toBe(true);
});

test("sửa địa điểm: trùng mã thì báo dưới ô mã, lưu lại thì giữ đủ thông tin cũ", async ({ page }) => {
  let sent: Record<string, unknown> = {};
  await openApp(page, `/terminals/edit/${SONG_THAN}`, {
    api: terminalsApi({
      "PUT /api/terminals/:id": ({ body, params }) => {
        sent = body;
        return body.code === "VNCLI" ? failure(409, "CONFLICT", "Terminal with code 'VNCLI' already exists") : { ...body, id: params.id };
      },
    }),
  });
  await expect(page.locator("#addressCountry")).toHaveValue("Việt Nam");
  await page.getByLabel("Mã UN/LOCODE").fill("vncli");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByText("Mã này đã có địa điểm khác dùng.")).toBeVisible();

  await page.getByLabel("Mã UN/LOCODE").fill("vnsth");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page).toHaveURL(new RegExp(`/terminals/show/${SONG_THAN}`));
  expect(sent).toMatchObject({
    addressCountry: "VN", code: "VNSTH", countryCode: "VN", latitude: 10.8405, notes: "Bãi xe, trả xe cuối ngày",
    workingHoursClose: "23:59:00", workingHoursOpen: "00:00:00",
  });
});

test("kho bãi trên điện thoại: bảng rồi tới bản đồ, không cuộn ngang cả trang", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await openApp(page, "/terminals", { api: terminalsApi() });
  await expect(page.getByRole("link", { name: "Kho Cát Lái" })).toBeVisible();
  await expect(page.getByText("Bản đồ", { exact: true })).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
