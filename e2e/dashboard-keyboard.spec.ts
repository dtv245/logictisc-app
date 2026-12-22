import { expect, test } from "@playwright/test";

test("Operations search opens by click, Enter, Space and Ctrl+K", async ({ page }) => {
  await page.goto("/e2e/fixtures/dashboard-panels.html");
  const search = page.getByRole("button", { name: "Search loads and drivers", exact: true });
  const dialog = page.getByRole("dialog", { name: "Search LogisticsX" });

  await search.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(search).toBeFocused();

  await search.press("Enter");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");

  await search.press("Space");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");

  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
});

// Bản đồ Leaflet "Show proposed routes" (NetworkMiniMap) đã bị gỡ khỏi dashboard ở f0a642d nên không còn kiểm tra ở đây.
test("Operations brief and timeline expose keyboard access", async ({ page }) => {
  await page.goto("/e2e/fixtures/dashboard-panels.html");

  const recommendation = page.getByRole("button", { name: "Reroute 5 drivers" });
  await recommendation.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review dispatch recommendation" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(recommendation).toBeFocused();

  const timelineBlock = page.getByRole("img", { name: /48117/ });
  await timelineBlock.focus();
  await expect(timelineBlock).toBeFocused();
  await expect(timelineBlock).toHaveAttribute("aria-label", /08:00–09:40/);
});

test("static KPI cards are not tab stops", async ({ page }) => {
  await page.goto("/e2e/fixtures/dashboard-panels.html");
  await expect(page.locator(".ops-kpi-item")).toHaveCount(6);
  await expect(page.locator(".ops-kpi-strip a, .ops-kpi-strip button")).toHaveCount(0);
});

test("dashboard focus-visible style is present for keyboard controls", async ({ page }) => {
  await page.goto("/e2e/fixtures/dashboard-panels.html");
  const search = page.getByRole("button", { name: "Search loads and drivers", exact: true });
  const pill = page.locator("button.ops-dashboard-header__pill");
  // Tab order follows the header: search, then the AI monitoring pill.
  await page.keyboard.press("Tab");
  await expect(search).toBeFocused();
  const focusRing = await page.locator(":focus-visible").evaluate((element) => {
    const style = getComputedStyle(element);
    return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
  });
  expect(focusRing.outlineStyle).toBe("solid");
  expect(focusRing.outlineWidth).toBe("2px");

  await page.keyboard.press("Tab");
  await expect(pill).toBeFocused();
  const pillOutline = await pill.evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(pillOutline).toBe("solid");
});
