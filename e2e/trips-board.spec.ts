import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// /trips là bảng chuyến xe (ResourceListPage); bản đồ tuyến nằm ở chi tiết chuyến.
const fixtureHtml = path.join(process.cwd(), "e2e/fixtures/trips-board-fixture.html");

const openFixture = async (page: import("@playwright/test").Page, pathname: string) => {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (route.request().resourceType() === "document" && url.pathname === pathname) {
      await route.fulfill({ body: fs.readFileSync(fixtureHtml, "utf8"), contentType: "text/html" });
      return;
    }
    await route.continue();
  });
};

test("trip list is a table without a map", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFixture(page, "/trips");

  await page.goto("/trips");
  await expect(page.locator(".ant-table-tbody tr.ant-table-row")).toHaveCount(2);
  await expect(page.locator("canvas.mapboxgl-canvas")).toHaveCount(0);

  const noHorizontalScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(noHorizontalScroll).toBeLessThanOrEqual(0);
});

test("?truck= filters the trip table by truck", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openFixture(page, "/trips");

  await page.goto("/trips?truck=truck-1");
  await expect(page.locator(".ant-table-tbody tr.ant-table-row")).toHaveCount(1);
  await expect(page.locator(".ant-table-tbody")).toContainText("4001");
  await expect(page.locator(".ant-table-tbody")).not.toContainText("4002");
});
