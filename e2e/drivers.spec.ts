/** Tài xế: lọc theo tình trạng, xem nhanh và điều kiện nhận chuyến. */
import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { AN, driverProfileApi } from "./fixtures/driverProfileApi";
import { driversApi } from "./fixtures/fleetApi";

test("danh sách tài xế: tab có số người, xem nhanh người quá hạn bằng lái thì nút xếp chuyến bị khóa", async ({ page }) => {
  const calls = await openApp(page, "/drivers", { api: driversApi() });

  await expect(page.getByRole("tab", { name: "Đang chạy 2" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Tất cả 6" })).toBeVisible();
  await page.getByRole("tab", { name: "Hết ca 1" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  expect(calls.some((call) => call.startsWith("GET /api/drivers?") && call.includes("availability=OFF_DUTY"))).toBe(true);

  await page.getByText("51C-290.45").click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("Bằng lái đã quá hạn 4 ngày")).toBeVisible();
  await expect(drawer.getByRole("button", { name: /^Xếp chuyến/ })).toBeDisabled();
});

test("tài xế đang chạy thì nút đổi thành theo dõi chuyến; điện thoại không cuộn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, "/drivers", { api: driversApi() });

  await page.getByText("0903 555 218").click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Theo dõi chuyến" })).toHaveAttribute("href", /live-tracking\?truck=/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("hồ sơ tài xế: sửa bằng lái gửi lại ảnh và không ghi đè số bằng đã che", async ({ page }) => {
  let sent: Record<string, unknown> = {};
  await openApp(page, `/drivers/${AN}?tab=papers`, {
    api: driverProfileApi({ "PUT /api/drivers/:id/licenses/:recordId": ({ body }) => (sent = body) }),
  });

  await page.getByRole("button", { name: "Việc khác: Bằng lái hạng C" }).click();
  await page.getByRole("menuitem", { name: "Sửa" }).click();
  await page.locator(".ant-select", { has: page.getByLabel("Hạng bằng") }).click();
  await page.getByTitle("CE, xe đầu kéo kéo rơ moóc").click();
  await page.getByRole("button", { name: "Lưu" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(sent).toMatchObject({ active: true, licenseClass: "CE", licenseNumber: null });
  expect(sent.expiryDate).toMatch(/T00:00:00\+07:00$/);
});

test("hồ sơ tài xế: tab nằm trong địa chỉ, phần lỗi không kéo theo cả trang", async ({ page }) => {
  await openApp(page, `/drivers/${AN}`, {
    api: driverProfileApi({ "GET /api/drivers/:id/violations": { __failure: { code: "INTERNAL_ERROR", message: "", status: 500 } } }),
  });

  await expect(page.getByText("Đạt 4/5")).toBeVisible();
  await page.getByRole("tab", { name: "Vi phạm và tai nạn" }).click();
  await expect(page).toHaveURL(/tab=safety/);
  await expect(page.getByRole("button", { name: "Thử lại" })).toHaveCount(1);
  await expect(page.getByText("Va quẹt khi lùi")).toBeVisible();
});

test("người làm lương mở hồ sơ nhân sự, không gọi phần không được xem", async ({ page }) => {
  const calls = await openApp(page, `/driver-profiles/${AN}`, { api: driverProfileApi(), roles: ["PAYROLL"] });

  await expect(page.getByTestId("driver-hr-page")).toBeVisible();
  await expect(page.getByText("Vietcombank, Thủ Đức")).toBeVisible();
  expect(calls.some((call) => /licenses|health-checks|sensitive|operational-status/.test(call))).toBe(false);
});

test("hồ sơ tài xế trên điện thoại không cuộn ngang ở tab nào", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, `/drivers/${AN}`, { api: driverProfileApi() });
  for (const tab of ["personal", "papers", "trips", "attendance", "safety", "payroll"]) {
    await page.goto(`/drivers/${AN}?tab=${tab}`);
    await expect(page.getByTestId("driver-profile-page")).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), tab).toBeLessThanOrEqual(0);
  }
});

test("thêm tài xế: phần lỗi giữ nguyên dữ liệu, lưu lại chỉ gửi phần chưa xong", async ({ page }) => {
  let isTaken = true;
  const sent: string[] = [];
  const note = (name: string, result: object) => () => {
    sent.push(name);
    return result;
  };
  await openApp(page, "/drivers/create", {
    api: driverProfileApi({
      "POST /api/drivers": note("driver", { id: AN }),
      "POST /api/drivers/:id/emergency-contacts": note("contact", { id: AN }),
      "PUT /api/drivers/:id/operational-status": ({ body }) => note(`status ${String(body.availability)}`, body)(),
      "PUT /api/drivers/:id/profile": ({ body }) => {
        sent.push(`profile ${String(body.nationalIdNumber)}`);
        return isTaken ? { __failure: { code: "DRIVER_PROFILE_IDENTIFIER_CONFLICT", message: "Identifier exists", status: 409 } } : body;
      },
    }),
  });

  await expect(page.getByRole("button", { name: "Lưu và cho nhận chuyến" })).toBeDisabled();
  await page.locator("#fullName").fill("Huỳnh Tấn Phát");
  await page.locator("#phoneNumber").fill("0935 662 180");
  await page.locator("#email").fill("phat@example.invalid");
  await page.getByLabel("Số CCCD").fill("079088004821");
  await page.getByLabel("Mức lương").fill("6000000");
  await page.locator("#groups_emergency-contacts_fullName").fill("Trần Thị Mai");
  await page.getByLabel("Quan hệ").fill("Vợ");
  await page.getByLabel("Số điện thoại").fill("0933 204 881");
  await page.getByRole("button", { name: "Lưu hồ sơ, bổ sung sau" }).click();

  await expect(page.getByText("Thông tin cá nhân: Đã có hồ sơ tài xế khác dùng các số định danh này.")).toBeVisible();
  await expect(page.locator("#fullName")).toBeDisabled();
  await expect(page.getByLabel("Số CCCD")).toHaveValue("079088004821");

  isTaken = false;
  await page.getByLabel("Số CCCD").fill("079088004822");
  await page.getByRole("button", { name: "Lưu hồ sơ, bổ sung sau" }).click();
  await expect(page).toHaveURL(new RegExp(`/drivers/show/${AN}`));
  expect(sent).toEqual(["driver", "profile 079088004821", "contact", "profile 079088004822", "status OFF_DUTY"]);
});

test("giấy tờ đến hạn: lọc theo loại, tải Excel và mở đúng phần giấy tờ của tài xế", async ({ page }) => {
  const calls = await openApp(page, "/drivers/expiring", { api: driversApi() });
  await expect(page.getByText("Còn 6 ngày")).toBeVisible();

  await page.getByRole("columnheader", { name: "Giấy tờ" }).getByRole("button").click();
  await page.getByRole("menuitem", { name: "Khám sức khỏe" }).click();
  await page.getByRole("button", { name: "Đồng ý" }).click();
  await expect(page.getByText("Còn 6 ngày")).toBeHidden();
  expect(calls.some((call) => call.includes("/api/drivers/expiring?") && call.includes("type=HEALTH_CHECK"))).toBe(true);

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất Excel" }).click();
  expect((await download).suggestedFilename()).toBe("giay-to-den-han_30-ngay.xlsx");

  await page.getByRole("link", { name: "Cập nhật giấy tờ của Nguyễn Văn An" }).click();
  await expect(page).toHaveURL(new RegExp(`/drivers/show/${AN}\\?tab=papers`));
});
