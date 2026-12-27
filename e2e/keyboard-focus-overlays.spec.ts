import { expect, test, type Locator, type Page } from "@playwright/test";

import { openOrders } from "./fixtures/ordersApi";

async function expectModalKeyboardFlow(page: Page, trigger: Locator, overlay: Locator, openKey: "Enter" | "Space" = "Enter") {
  await trigger.focus();
  await page.keyboard.press(openKey);
  await expect(overlay).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest(".ant-modal, .ant-drawer")))).toBe(true);

  for (let index = 0; index < 5; index += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest(".ant-modal, .ant-drawer")))).toBe(true);
  }
  await page.keyboard.press("Shift+Tab");
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest(".ant-modal, .ant-drawer")))).toBe(true);

  await page.keyboard.press("Escape");
  await expect(overlay).toBeHidden();
  await expect(trigger).toBeFocused();
}

test("Load list create button works from the keyboard and opens the create page", async ({ page }) => {
  await openOrders(page, "/loads");
  const trigger = page.getByRole("link", { name: "Tạo đơn hàng" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/loads\/create$/u);
  await expect(page.locator(".resource-form-modal")).toHaveCount(0);
});

test("Load quick view opens from the load number or the row itself, and Escape gives focus back", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-fixture.html?route=%2Floads");
  const row = page.locator("tr.ant-table-row").first();
  const drawer = page.getByRole("dialog", { name: /48291/ });
  await expectModalKeyboardFlow(page, row.getByRole("link", { name: "48291", exact: true }), drawer);

  await row.getByText("Acme Retail").click();
  await expect(drawer).toBeVisible();
  await drawer.getByText("Mở đầy đủ").click();
  await expect(page.getByRole("tab").first()).toBeVisible();
  await expect(drawer).toBeHidden();
});

test("Optimization confirmation modal supports keyboard focus, Escape and focus restoration", async ({ page }) => {
  await page.goto("/e2e/fixtures/keyboard-focus.html");
  const trigger = page.getByRole("button", { name: "Open optimization confirmation" });
  await expectModalKeyboardFlow(page, trigger, page.getByRole("dialog", { name: "Optimization run confirmation" }));
});

test("Documents detail drawer supports keyboard focus, Escape and focus restoration", async ({ page }) => {
  await page.goto("/e2e/fixtures/keyboard-focus.html");
  const trigger = page.getByRole("button", { name: "Open documents drawer" });
  await expectModalKeyboardFlow(page, trigger, page.getByRole("dialog", { name: "Chi tiết tài liệu" }));
});

// Nút thông báo trong thanh bên đã bị gỡ ở lần thiết kế lại sidebar (2b3e4c6), nên không còn bài kiểm tra popover thông báo.

test("Load detail tabs remain keyboard operable; no overlay exists to trap or restore focus", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-fixture.html?route=%2Floads%2Fshow%2F101");
  const timeline = page.getByRole("tab").nth(1);
  await timeline.focus();
  await page.keyboard.press("Enter");
  await expect(timeline).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toBeVisible();
  await expect(page.locator(".ant-modal, .ant-drawer")).toHaveCount(0);
});

test("finance menu group opens and closes with Enter and keeps focus on its title", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-role-fixture.html?role=ACCOUNTANT&route=%2Foperations");
  const trigger = page.getByRole("menuitem", { name: "Tài chính" });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Hóa đơn" })).toBeVisible();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("quick search opens by click, Enter, Space and Ctrl K, takes the typing and gives focus back", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-fixture.html?route=%2Ftrips");
  const trigger = page.getByRole("button", { name: "Tìm đơn, chuyến, biển số" });
  const input = page.getByRole("combobox", { name: "Tìm đơn, chuyến, biển số" });
  const openers = [
    () => trigger.click(),
    () => trigger.press("Enter"),
    () => trigger.press("Space"),
    () => page.keyboard.press("Control+k"),
  ];
  for (const open of openers) {
    await open();
    await expect(input).toBeFocused();
    await page.keyboard.type("bang luong");
    await expect(page.getByRole("option", { name: "Bảng lương", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(input).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});
