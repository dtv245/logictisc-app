import { expect, test, type Page, type Route } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

import { isMapboxTokenMissing } from "./fixtures/mapboxToken";

const fixtureHtml = path.join(process.cwd(), "e2e/fixtures/tms-pages-fixture.html");
const screenshotDirectory = path.join(process.cwd(), process.env.SCREENSHOT_DIR || "test-results/screenshots/tms-pages-review");

const now = Date.now();
const loadId = "55a0f59a-274f-48ef-862c-5f53d1ff9eaf";
const truckId = "f075b876-274f-48ef-862c-5f53d1ff9eaf";
const decisionId = "d2588d0d-ff3c-4547-bfbb-35309cc916fa";

const loads = [
  {
    id: loadId,
    number: 48291,
    name: "Oakland → Sacramento Express",
    type: "REEFER",
    status: "in_transit",
    distance: 88,
    isInProximity: true,
    customerId: "customer-fixture-1",
    customerName: "Acme Retail",
    assignedTruckId: truckId,
    assignedTruckNumber: "TR-5531",
    assignedDispatcherName: "Nhân viên điều phối",
    source: "manual",
    isHazmat: false,
    deliveryCostAmount: 1842,
    deliveryCostCurrency: "USD",
    version: 2,
    requestedPickupDate: new Date(now - 3_600_000).toISOString(),
    requestedDeliveryDate: new Date(now + 3_600_000).toISOString(),
    dispatchedAt: new Date(now - 2_700_000).toISOString(),
    pickedUpAt: new Date(now - 1_800_000).toISOString(),
    originAddressLine1: "Oakland DC Dock 4",
    originAddressCity: "Oakland",
    originAddressState: "CA",
    originAddressZipCode: "94601",
    originAddressCountry: "USA",
    originLocationLatitude: 37.8044,
    originLocationLongitude: -122.2712,
    destinationAddressLine1: "Sacramento Terminal",
    destinationAddressCity: "Sacramento",
    destinationAddressState: "CA",
    destinationAddressZipCode: "95814",
    destinationAddressCountry: "USA",
    destinationLocationLatitude: 38.5816,
    destinationLocationLongitude: -121.4944,
    notes: "Dữ liệu fixture E2E theo schema LoadResponse.",
  },
  {
    id: "73a1c92e-160c-4b95-a97d-4cc04bc7bd1a",
    number: 48292,
    name: "Los Angeles → Phoenix Reefer",
    type: "REEFER",
    status: "dispatched",
    distance: 372,
    isInProximity: false,
    customerId: "customer-fixture-2",
    customerName: "Global Foods",
    assignedTruckId: null,
    assignedTruckNumber: null,
    source: "manual",
    isHazmat: true,
    hazmatClass: "3",
    deliveryCostAmount: 2920,
    deliveryCostCurrency: "USD",
    version: 1,
    requestedPickupDate: new Date(now + 3_600_000).toISOString(),
    requestedDeliveryDate: new Date(now + 86_400_000).toISOString(),
    dispatchedAt: new Date(now - 900_000).toISOString(),
    weightLbs: 8000,
    originAddressCity: "Los Angeles",
    originLocationLatitude: 34.0522,
    originLocationLongitude: -118.2437,
    destinationAddressCity: "Phoenix",
    destinationLocationLatitude: 33.4484,
    destinationLocationLongitude: -112.074,
  },
  {
    id: "1a7a30eb-7c05-4d2b-8b7b-58ac011bc247",
    number: 48293,
    name: "Seattle → Portland Dry Van",
    type: "DRY_VAN",
    status: "delivered",
    distance: 174,
    isInProximity: false,
    customerId: "customer-fixture-3",
    customerName: "Pacific Logistics",
    assignedTruckId: truckId,
    assignedTruckNumber: "TR-5531",
    source: "manual",
    isHazmat: false,
    version: 1,
    requestedPickupDate: new Date(now - 86_400_000).toISOString(),
    requestedDeliveryDate: new Date(now - 82_800_000).toISOString(),
    deliveredAt: new Date(now - 300_000).toISOString(),
    originAddressCity: "Seattle",
    destinationAddressCity: "Portland",
  },
];

const trucks = [
  {
    id: truckId,
    number: "TR-5531",
    type: "REEFER",
    vehicleCapacity: 46000,
    status: "in_use",
    make: "Freightliner",
    model: "Cascadia Evolution",
    year: 2024,
    vin: "1FUJGLDR8KLKM1234",
    licensePlate: "8ABC123",
    licensePlateState: "CA",
    isHazmatPlacarded: false,
    mainDriverId: "driver-fixture-1",
    mainDriverName: "Nguyễn Văn An",
    secondaryDriverId: null,
    secondaryDriverName: null,
    adrEquipmentIsAdrCertified: false,
    adrEquipmentAllowedClasses: "",
    currentLocationLatitude: 37.8044,
    currentLocationLongitude: -122.2712,
  },
  {
    id: "b4d3f3e2-8b53-4be8-8f97-29cf9b21e20c",
    number: "TR-4412",
    type: "BOX_TRUCK",
    vehicleCapacity: 26000,
    status: "available",
    make: "International",
    model: "MV",
    year: 2023,
    vin: null,
    licensePlate: "7XYZ456",
    licensePlateState: "CA",
    isHazmatPlacarded: false,
    mainDriverId: null,
    mainDriverName: null,
    secondaryDriverId: null,
    secondaryDriverName: null,
    adrEquipmentIsAdrCertified: false,
    adrEquipmentAllowedClasses: "",
    currentLocationLatitude: 34.0522,
    currentLocationLongitude: -118.2437,
  },
];

const suggestion = {
  decisionId,
  rank: 1,
  truckId,
  tripId: null,
  truckNumber: "TR-5531",
  driverId: "driver-fixture-1",
  driverName: "Nguyễn Văn An",
  score: 0.92,
  confidence: "high",
  reasoning: "Đề xuất fixture để kiểm tra bố cục màn duyệt AI.",
  metrics: {
    deadheadMiles: 8,
    expectedMarginRatio: 0.18,
    hosRemainingHours: 7.5,
    onTimeProbability: 0.94,
    totalDistanceMiles: 88,
  },
  status: "PENDING",
};

const routes = [
  { path: "/tms", title: "Tổng quan", marker: "tms-dashboard", slug: "overview" },
  { path: "/tms/dispatch", title: "Điều phối", marker: "dispatch-board", slug: "dispatch" },
  { path: "/tms/live-tracking", title: "Bản đồ xe", marker: "live-tracking-list", slug: "live-tracking" },
] as const;

const isMapWorkspace = (path: string) => path === "/tms/live-tracking";
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const testViewports = [320, 375, 768, 1024, 1440, 1920] as const;

async function fulfillJson(route: Route, body: unknown): Promise<void> {
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function installTmsFixture(page: Page): Promise<string[]> {
  const unexpectedApiRequests: string[] = [];
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());

    if (request.resourceType() === "document" && (
      url.pathname === "/tms"
      || url.pathname.startsWith("/tms/")
    )) {
      await route.fulfill({ path: fixtureHtml, contentType: "text/html" });
      return;
    }

    if (url.hostname === "tile.openstreetmap.org") {
      await route.fulfill({
        status: 200,
        contentType: "image/png",
        body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jLZ8AAAAASUVORK5CYII=", "base64"),
      });
      return;
    }

    if (url.hostname === "router.project-osrm.org") {
      await fulfillJson(route, {
        code: "Ok",
        routes: [{
          distance: 141622,
          duration: 7890,
          geometry: { type: "LineString", coordinates: [[-122.2712, 37.8044], [-121.8, 38.1], [-121.4944, 38.5816]] },
        }],
      });
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      const apiKey = `${request.method()} ${url.pathname}`;
      const allowedApi = new Set([
        "GET /api/loads",
        "GET /api/loads/dispatch-board/risk",
        "GET /api/loads/dispatch-board/unassigned",
        "GET /api/trucks",
        "GET /api/trips",
        // Bản đồ vẽ kho bãi khi có khóa Mapbox.
        "GET /api/terminals",
        "GET /api/ai/dispatch/pending",
        "POST /api/ai/loads/overview",
        "GET /api/ai/features",
        // The app header asks for expiring driver documents on every page.
        "GET /api/drivers/expiring",
        "GET /api/drivers/attendance/overview",
        "GET /api/notifications",
        ...loads.flatMap((load) => [
          `GET /api/loads/${load.id}`,
          `GET /api/ai/loads/${load.id}/status`,
        ]),
      ]);
      if (!allowedApi.has(apiKey) && !/^GET \/api\/loads\/[^/]+\/timeline$/.test(apiKey)) {
        unexpectedApiRequests.push(apiKey);
      }

      if (url.pathname === "/api/loads" && request.method() === "GET") {
        await fulfillJson(route, { data: { items: loads, totalItems: loads.length, totalPages: 1, currentPage: 1, pageSize: 100 } });
        return;
      }
      const requestedLoad = loads.find((load) => url.pathname === `/api/loads/${load.id}`);
      if (requestedLoad && request.method() === "GET") {
        await fulfillJson(route, { data: requestedLoad });
        return;
      }
      const statusLoad = loads.find((load) => url.pathname === `/api/ai/loads/${load.id}/status`);
      if (statusLoad && request.method() === "GET") {
        await fulfillJson(route, { data: {
          loadId: statusLoad.id,
          gapStatus: "clear",
          blockingGapsCount: 0,
          dispatchStatus: statusLoad.id === loadId ? "SUGGESTED" : "UNASSIGNED",
          latestSessionId: null,
          capabilities: { canApprove: true, canReject: true, canRerun: false, canViewRuns: true },
        } });
        return;
      }
      if (url.pathname === "/api/loads/dispatch-board/risk" && request.method() === "GET") {
        await fulfillJson(route, {
          data: {
            items: [{
              load: loads[0],
              unassignedTruck: false,
              riskReasons: [{ code: "PICKUP_OVERDUE", message: "Lô hàng fixture cần chú ý." }],
            }],
            totalItems: 1,
            totalPages: 1,
            currentPage: 1,
            pageSize: 20,
          },
        });
        return;
      }
      if (url.pathname === "/api/loads/dispatch-board/unassigned" && request.method() === "GET") {
        const unassignedLoads = loads.filter((load) => !load.assignedTruckId);
        await fulfillJson(route, {
          data: {
            items: unassignedLoads,
            totalItems: unassignedLoads.length,
            totalPages: 1,
            currentPage: 1,
            pageSize: 20,
          },
        });
        return;
      }
      if (url.pathname === "/api/drivers/expiring" && request.method() === "GET") {
        await fulfillJson(route, { data: { items: [], totalItems: 0, totalPages: 0, currentPage: 1, pageSize: 20 } });
        return;
      }
      if (url.pathname === "/api/trips" && request.method() === "GET") {
        await fulfillJson(route, { data: { items: [], totalItems: 0, totalPages: 0, currentPage: 1, pageSize: 100 } });
        return;
      }
      if (url.pathname === "/api/trucks" && request.method() === "GET") {
        await fulfillJson(route, { data: { items: trucks, totalItems: trucks.length, totalPages: 1, currentPage: 1, pageSize: 100 } });
        return;
      }
      if (url.pathname === "/api/ai/dispatch/pending" && request.method() === "GET") {
        await fulfillJson(route, [suggestion]);
        return;
      }
      if (url.pathname === "/api/ai/loads/overview" && request.method() === "POST") {
        await fulfillJson(route, [{
          loadId,
          gapStatus: "clear",
          blockingGapsCount: 0,
          warningGapsCount: 0,
          dispatchStatus: "pending",
          latestDecisionId: decisionId,
          suggestedTruckId: truckId,
          suggestedTruckNumber: "TR-5531",
          capabilities: { canApprove: true, canReject: true, canRerun: false, canViewRuns: true },
        }]);
        return;
      }
      if (url.pathname === "/api/ai/features" && request.method() === "GET") {
        await fulfillJson(route, { data: { enabled: false, dryRun: false } });
        return;
      }
      if (url.pathname.endsWith("/timeline") && request.method() === "GET") {
        await fulfillJson(route, {
          loadId,
          loadNumber: "48291",
          currentStatus: "in_transit",
          events: [],
        });
        return;
      }

      await fulfillJson(route, { data: [] });
      return;
    }

    await route.continue();
  });
  return unexpectedApiRequests;
}

async function expectPageMarker(page: Page, marker: string): Promise<void> {
  if (marker === "tms-dashboard") {
    await expect(page.locator(".overview-page")).toBeVisible();
    return;
  }
  if (["dispatch-board", "live-tracking-list"].includes(marker)) {
    const element = page.locator(`[data-testid="${marker}"]`);
    await expect(element).toBeVisible();
    return;
  }
  await expect(page.getByText(marker, { exact: false }).first()).toBeVisible();
}

/** Từ 992: danh sách nằm cạnh bản đồ, bản đồ vừa hết khung nhìn. Hẹp hơn: bản đồ nằm trên danh sách. */
async function expectMapBesideList(page: Page, width: number): Promise<void> {
  // Đọc cùng lúc hai khung trong một lượt evaluate và chờ sau setViewportSize để không lệch giữa lúc thanh bên vừa đóng/mở.
  await expect.poll(async () => {
    const rects = await page.evaluate(() => {
      const map = document.querySelector(".map-shell")?.getBoundingClientRect();
      const list = document.querySelector('[data-testid="live-tracking-list"]')?.getBoundingClientRect();
      if (!map || !list || map.width === 0 || list.width === 0) return null;
      return {
        map: { x: map.x, y: map.y, width: map.width, height: map.height },
        list: { x: list.x, y: list.y, width: list.width, height: list.height },
        viewportHeight: window.innerHeight,
      };
    });
    if (!rects) return "missing";
    if (width < 992) {
      return rects.map.y + rects.map.height <= rects.list.y + 1
        ? "ok"
        : `stacked:${rects.map.y + rects.map.height}>${rects.list.y}`;
    }
    if (rects.map.x < rects.list.x + rects.list.width - 1) {
      return `overlap:${rects.map.x}<${rects.list.x + rects.list.width}`;
    }
    if (rects.map.y + rects.map.height > rects.viewportHeight + 1) {
      return `overflowY:${rects.map.y + rects.map.height}>${rects.viewportHeight}`;
    }
    if (rects.map.height <= 560) {
      return `short:${rects.map.height}`;
    }
    return "ok";
  }).toBe("ok");
}

test("TMS deep links render after refresh and have no unauthenticated API failures", async ({ page }) => {
  const unexpectedApiRequests = await installTmsFixture(page);
  const authenticationMessages: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Authentication is required")) authenticationMessages.push(message.text());
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  for (const route of routes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(route.path);
    await expectPageMarker(page, route.marker);
    if (isMapWorkspace(route.path)) {
      await expectMapBesideList(page, page.viewportSize()?.width ?? 0);
    }
    await expect(page).toHaveURL(new RegExp(`${escapeRegExp(route.path)}(?:[?&].*)?$`));
    await page.reload();
    await expectPageMarker(page, route.marker);
    if (isMapWorkspace(route.path)) {
      await expectMapBesideList(page, page.viewportSize()?.width ?? 0);
    }
  }

  expect(unexpectedApiRequests).toEqual([]);
  expect(authenticationMessages).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("keeps one active map canvas and valid loading markup across TMS navigation", async ({ page }) => {
  test.skip(isMapboxTokenMissing, "VITE_MAPBOX_ACCESS_TOKEN is not set");
  await installTmsFixture(page);
  const invalidNestingWarnings: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("validateDOMNesting")) invalidNestingWarnings.push(message.text());
  });

  await page.goto("/tms");
  await expectPageMarker(page, "tms-dashboard");
  await expect(page.locator("canvas.mapboxgl-canvas")).toHaveCount(1);
  for (const [role, label, url, canvases] of [
    ["menuitem", "Điều phối", /\/tms\/dispatch(?:\?.*)?$/, 1],
    ["tab", "Theo dõi", /\/tms\/live-tracking(?:\?.*)?$/, 1],
    ["tab", "Hàng chờ", /\/tms\/dispatch(?:\?.*)?$/, 1],
    ["menuitem", "Tổng quan", /\/tms(?:\?.*)?$/, 1],
  ] as const) {
    await page.getByRole(role, { name: new RegExp(`^${label}`) }).click();
    await expect(page).toHaveURL(url);
    await expect(page.locator("canvas.mapboxgl-canvas")).toHaveCount(canvases);
  }
  expect(invalidNestingWarnings).toEqual([]);
});

test("the dispatch page links to the order form", async ({ page }) => {
  await installTmsFixture(page);
  await page.goto("/tms/dispatch");
  await expect(page.getByRole("link", { name: "Tạo đơn hàng" })).toHaveAttribute("href", "/loads/create");
});

test("sidebar navigation preserves browser history and query-only updates do not remount the page shell", async ({ page }) => {
  await installTmsFixture(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tms");
  await expectPageMarker(page, "tms-dashboard");

  await page.getByRole("menuitem", { name: /^Điều phối/ }).click();
  await expect(page).toHaveURL(/\/tms\/dispatch(?:\?.*)?$/);
  await expectPageMarker(page, "dispatch-board");
  await page.evaluate(() => {
    (window as Window & { __tmsTransitionNode?: Element | null }).__tmsTransitionNode = document.querySelector(".app-route-transition");
  });
  await page.getByRole("tab", { name: /^Chờ duyệt/ }).click();
  await expect(page).toHaveURL(/view=pending/);
  await page.getByRole("link", { name: "Đề xuất trước đây" }).click();
  await expect(page).toHaveURL(/tab=history/);
  await expect.poll(() => page.evaluate(() => {
    const w = window as Window & { __tmsTransitionNode?: Element | null };
    return w.__tmsTransitionNode === document.querySelector(".app-route-transition");
  })).toBe(true);

  await page.getByRole("tab", { name: /^Theo dõi/ }).click();
  await expect(page).toHaveURL(/\/tms\/live-tracking/);
  await expectPageMarker(page, "live-tracking-list");
  // Chuyển tab trong Điều phối dùng chung khóa trang nên không dựng lại khung.
  await expect.poll(() => page.evaluate(() => {
    const w = window as Window & { __tmsTransitionNode?: Element | null };
    return w.__tmsTransitionNode === document.querySelector(".app-route-transition");
  })).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/tms\/dispatch\?tab=history/);
  await expect(page.getByTestId("dispatch-history")).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/\/tms\/live-tracking/);
  await expectPageMarker(page, "live-tracking-list");
});

test("captures each mounted TMS page at responsive target widths", async ({ page }) => {
  fs.mkdirSync(screenshotDirectory, { recursive: true });
  const unexpectedApiRequests = await installTmsFixture(page);

  for (const route of routes) {
    await page.goto(route.path);
    await expectPageMarker(page, route.marker);

    for (const width of testViewports) {
      await page.setViewportSize({ width, height: 900 });
      await expectPageMarker(page, route.marker);
      if (isMapWorkspace(route.path)) {
        await expectMapBesideList(page, width);
      }
      const overflow = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
      }));
      expect(overflow.page, `${route.path} overflows at ${width}px`).toBeLessThanOrEqual(overflow.viewport);
      await page.screenshot({
        path: path.join(screenshotDirectory, `${route.slug}-${width}.png`),
        fullPage: true,
        animations: "disabled",
      });
    }
  }

  expect(unexpectedApiRequests).toEqual([]);
});

test("captures the overview at 1440px and 1920px", async ({ page }) => {
  fs.mkdirSync(screenshotDirectory, { recursive: true });
  await installTmsFixture(page);

  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 1080 });
    await page.goto("/tms");
    await expectPageMarker(page, "tms-dashboard");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({
      path: path.join(screenshotDirectory, `overview-${width}.png`),
      fullPage: true,
    });
  }
});
