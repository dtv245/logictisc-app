import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

// Mapbox needs a public token: local runs read it from .env; CI gets it from the VITE_MAPBOX_ACCESS_TOKEN secret.
const missingMapboxToken = Boolean(process.env.CI) && !process.env.VITE_MAPBOX_ACCESS_TOKEN;
test.skip(missingMapboxToken, "VITE_MAPBOX_ACCESS_TOKEN is not set");

const fixtureHtml = path.join(process.cwd(), "e2e/fixtures/trips-board-fixture.html");
const tripId = "11111111-1111-4111-8111-111111111111";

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

test("trip board matches the load screen and reuses the map across navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFixture(page, "/trips");

  await page.goto(`/trips?trip=${tripId}`);
  await expect(page.locator("canvas.mapboxgl-canvas")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-testid='trips-queue'] [data-testid^='trip-queue-item-']")).toHaveCount(2);
  await expect(page.locator(".tms-context-bar")).toHaveCount(1);
  await expect(page.locator(".tms-context-nav")).toHaveCount(1);
  await expect(page.locator(".tms-context-nav button")).toHaveCount(3);
  await expect(page.locator("[data-testid='trip-route-bar']")).toContainText("Hồ Chí Minh");

  const noHorizontalScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(noHorizontalScroll).toBeLessThanOrEqual(0);

  // Tag the canvas, leave the map screen and come back: the same Mapbox
  // instance (same canvas node) must be adopted instead of rebuilding it.
  const tagged = await page.evaluate(() => {
    const canvas = document.querySelector("canvas.mapboxgl-canvas");
    if (!canvas) return false;
    (canvas as HTMLCanvasElement).dataset.mapReuseProbe = "first";
    return true;
  });
  expect(tagged).toBe(true);

  await page.click("#go-blank");
  await expect(page).toHaveURL(/\/blank$/);
  // The parked map is detached from the document, not destroyed.
  await expect(page.locator("canvas.mapboxgl-canvas")).toHaveCount(0);

  await page.click("#back-to-trips");
  await expect(page).toHaveURL(new RegExp(`/trips\\?trip=${tripId}`));
  await expect(page.locator("canvas.mapboxgl-canvas")).toHaveAttribute("data-map-reuse-probe", "first");
  await expect(page.locator(".mapboxgl-map")).toHaveCount(1);
});

test("trip board keeps the top overlays apart at 390x844", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openFixture(page, "/trips");

  await page.goto(`/trips?trip=${tripId}`);
  await expect(page.locator("canvas.mapboxgl-canvas")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".map-shell__dispatch-status")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".map-shell__legend")).toBeVisible({ timeout: 30_000 });

  const boxes = await page.evaluate(() => {
    const rect = (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const { top, bottom } = el.getBoundingClientRect();
      return { top, bottom };
    };
    return {
      topOverlay: rect(".map-shell__top"),
      status: rect(".map-shell__dispatch-status"),
      legend: rect(".map-shell__legend"),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });

  expect(boxes.topOverlay).not.toBeNull();
  expect(boxes.status).not.toBeNull();
  expect(boxes.legend).not.toBeNull();
  expect(boxes.status!.top).toBeGreaterThanOrEqual(boxes.topOverlay!.bottom);
  expect(boxes.legend!.top).toBeGreaterThanOrEqual(boxes.status!.bottom);
  expect(boxes.scrollWidth).toBeLessThanOrEqual(boxes.innerWidth);
});
