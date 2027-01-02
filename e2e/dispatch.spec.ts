import { expect, test } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { decisionId, dispatchApi, loadId, suggestion, type DispatchCalls } from "./fixtures/dispatchApi";
import { tripId } from "./fixtures/tripsApi";

test("duyệt một đề xuất: đọc cảnh báo, duyệt, mở chuyến vừa nhận đơn", async ({ page }) => {
  const calls: DispatchCalls = {};
  await openApp(page, "/tms/dispatch", { api: dispatchApi({ licenseExpiring: true }, calls) });

  // Màn 1280 chỉ mở một cột: bấm vào đơn thì cột xe mở ra.
  await page.getByText("1024, Minh Phát").click();
  const approve = page.getByTestId("suggestion-approve");
  await expect(approve).toBeDisabled();
  await page.getByTestId("dispatch-read-warnings").check();
  await approve.click();

  await expect(page).toHaveURL(new RegExp(`/trips/show/${tripId(312)}`));
  expect(calls.approve).toBe(decisionId(1));
});

test("xếp xe cho đơn chưa có đề xuất, gửi kèm lời dặn", async ({ page }) => {
  const calls: DispatchCalls = {};
  await openApp(page, `/tms/dispatch?shipment=${loadId(1024)}`, {
    api: dispatchApi({ pending: [], runResult: [suggestion(1)] }, calls),
  });

  await page.getByLabel("Dặn thêm cho AI").fill("Ưu tiên tài xế quen đường Cần Thơ");
  await page.getByTestId("dispatch-run").click();

  await expect(page.getByTestId("dispatch-trucks")).toContainText("51C-482.16");
  expect(calls.run).toMatchObject({ loadId: loadId(1024), instructions: "Ưu tiên tài xế quen đường Cần Thơ", mode: "HumanInTheLoop" });
});

test("từ chối kèm lý do rồi app đưa xe kế tiếp lên", async ({ page }) => {
  const calls: DispatchCalls = {};
  await openApp(page, `/tms/dispatch?decision=${decisionId(1)}`, { api: dispatchApi({}, calls) });

  await page.getByTestId("suggestion-reject").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Cần xe có bửng nâng").click();
  await dialog.getByRole("button", { name: "Lưu lý do" }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("dispatch-trucks")).not.toContainText("51C-482.16");
  expect(calls.reject).toMatchObject({ id: decisionId(1), reason: "Cần xe có bửng nâng" });
});

test("chờ duyệt: chỉ có đơn đang có đề xuất, mở được đề xuất trước đây rồi quay lại", async ({ page }) => {
  await openApp(page, "/tms/dispatch", { api: dispatchApi() });
  await page.getByRole("tab", { name: /^Chờ duyệt/ }).click();
  await expect(page).toHaveURL(/view=pending/);

  const orders = page.getByTestId("dispatch-orders");
  await expect(orders.getByRole("radio")).toHaveCount(1);
  await expect(orders).toContainText("1024, Minh Phát");
  await orders.getByRole("link", { name: "Đề xuất trước đây" }).click();
  await expect(page.getByTestId("dispatch-history")).toBeVisible();
  await page.getByRole("link", { name: "Về Chờ duyệt" }).click();
  await expect(orders).toBeVisible();
});

test("màn rộng mở cả hai cột, thu từng cột thì bản đồ rộng ra", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openApp(page, "/tms/dispatch", { api: dispatchApi() });
  await expect(page.getByTestId("suggestion-approve")).toBeVisible();

  const map = page.getByTestId("dispatch-map");
  const before = (await map.boundingBox())!.width;
  await page.getByRole("button", { name: "Thu cột Đơn chờ xếp xe" }).click();
  await expect(page.getByRole("button", { name: "Mở cột Đơn chờ xếp xe" })).toBeFocused();
  expect((await map.boundingBox())!.width).toBeGreaterThan(before + 200);
});

test("đơn thiếu trọng lượng: bấm Bổ sung là mở được chỗ điền", async ({ page }) => {
  await openApp(page, "/tms/dispatch", { api: dispatchApi() });
  await page.getByRole("button", { name: "Bổ sung" }).click();
  await expect(page.getByRole("dialog")).toContainText("1026");
});

test("link cũ dẫn đúng chỗ mới", async ({ page }) => {
  await openApp(page, "/tms/approvals", { api: dispatchApi() });
  await expect(page).toHaveURL(/\/tms\/dispatch$/);
  await page.goto("/tms/dispatch?tab=tracking");
  await expect(page).toHaveURL(/\/tms\/live-tracking$/);
});

test("màn hẹp không tràn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openApp(page, "/tms/dispatch", { api: dispatchApi() });
  await expect(page.getByTestId("suggestion-approve")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
