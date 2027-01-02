import { expect, test, type Locator, type Page } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { invoicesApi } from "./fixtures/invoicesApi";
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

test("Load list create button works from the keyboard and opens the 680px create drawer", async ({ page }) => {
  await openOrders(page, "/loads");
  const trigger = page.getByRole("link", { name: "Tạo đơn hàng" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/loads\/create$/u);
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(page.locator(".resource-form-modal")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/loads(\?|$)/u);
  await expect(trigger).toBeFocused();
});

test("Load quick view opens from the load number or the row itself, and Escape gives focus back", async ({ page }) => {
  await openOrders(page, "/loads");
  const row = page.locator("tr.ant-table-row").first();
  const drawer = page.getByRole("dialog", { name: /1024/ });
  await expectModalKeyboardFlow(page, row.getByRole("link", { name: "1024", exact: true }), drawer);

  await row.getByText("Minh Phát").click();
  await expect(drawer).toBeVisible();
  await drawer.getByText("Mở đầy đủ").click();
  await expect(page.getByTestId("load-show-page")).toBeVisible();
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
  await expectModalKeyboardFlow(page, trigger, page.getByRole("dialog", { name: "bill-of-lading.pdf" }));
});

// Nút thông báo trong thanh bên đã bị gỡ ở lần thiết kế lại sidebar (2b3e4c6), nên không còn bài kiểm tra popover thông báo.

test("Load detail opens its financial drawer from the keyboard, and Escape gives focus back", async ({ page }) => {
  await openOrders(page, "/loads/show/00000000-0000-4000-8000-000000001022");
  await expectModalKeyboardFlow(page, page.getByTestId("load-open-finance"), page.getByRole("dialog", { name: "Tiền của đơn" }));
});

test("finance menu group opens and closes with keyboard and keeps focus on its title", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-role-fixture.html?role=ACCOUNTANT&route=%2Foperations");
  const trigger = page.getByRole("menuitem", { name: "Tài chính" });
  // Mặc định thu gọn (64px): Enter mở bảng con, Escape đóng và giữ tiêu điểm trên nhóm.
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Hóa đơn" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  // Mở rộng menu (220px): Enter đóng/mở nhóm tại chỗ và giữ tiêu điểm trên tiêu đề nhóm.
  await page.getByRole("button", { name: "Mở rộng thanh điều hướng" }).click();
  const nav = page.getByRole("navigation", { name: "Thanh điều hướng" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(nav.getByRole("menuitem", { name: "Hóa đơn" })).toBeVisible();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("collapsed menu group keeps focus when Escape follows Enter right away", async ({ page }) => {
  await page.goto("/e2e/fixtures/sider-role-fixture.html?role=ACCOUNTANT&route=%2Foperations");
  const trigger = page.getByRole("menuitem", { name: "Tài chính" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  // Thư viện đưa tiêu điểm vào bảng con trễ vài khung hình, nên phải xem lại sau khi bảng đã đóng hẳn.
  await expect(page.getByRole("menuitem", { name: "Hóa đơn" })).toBeHidden();
  await page.waitForTimeout(400);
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

test("the tab row keeps its full width until the quick search is at its smallest", async ({ page }) => {
  await openApp(page, "/invoices", { api: invoicesApi() });
  await page.getByRole("tab").first().waitFor();
  // Mỗi máy một phông chữ, nên thử nhiều cỡ chữ để chắc chắn gặp lúc ô tìm mới thu một phần.
  await page.addStyleTag({ content: ".app-header * { letter-spacing: var(--test-spacing, 0) !important }" });
  let partlyShrunk = 0;
  for (let step = -12; step <= 12; step += 1) {
    await page.evaluate((spacing) => document.documentElement.style.setProperty("--test-spacing", `${spacing}px`), step / 20);
    await page.waitForTimeout(150);
    const { missing, search } = await page.evaluate(() => {
      const width = (selector: string) => document.querySelector(selector)?.getBoundingClientRect().width ?? 0;
      return {
        missing: width(".app-header .ant-tabs-nav-list") - width(".app-header .ant-tabs-nav-wrap"),
        search: width(".app-search"),
      };
    });
    if (search <= 141) continue;
    if (search < 179) partlyShrunk += 1;
    // Thiếu dù chỉ 0,1px thì nút "thêm" của hàng tab hiện rồi ẩn mãi, tab rung và không bấm được.
    expect(missing, `cỡ chữ ${step / 20}px, ô tìm rộng ${search}px`).toBeLessThan(0.05);
  }
  expect(partlyShrunk).toBeGreaterThan(0);
});
