import { expect, test } from "@playwright/test";

import { failure, openApp } from "./fixtures/appApi";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";
import { loadId } from "./fixtures/dispatchApi";
import { emptyOverviewApi, overviewApi } from "./fixtures/overviewApi";
import { tripId } from "./fixtures/tripsApi";

const address = "/tms";

test("vận hành hôm nay: việc gấp nhất đứng đầu và mỗi việc dẫn tới chỗ xử lý", async ({ page }) => {
  const calls = await openApp(page, address, { api: overviewApi() });

  const kpi = (name: string) => page.getByRole("link").filter({ hasText: name });
  await expect(kpi("Đơn đang mở")).toContainText("3 chờ xe, 1 đã có xe");
  await expect(kpi("Chuyến trễ")).toContainText("Chuyến 310, trễ 35 phút");
  await expect(kpi("Xe sẵn sàng")).toHaveAttribute("href", "/tms/live-tracking?vehicleFilter=free");

  const tasks = page.getByRole("region", { name: "Việc cần làm" });
  await expect(tasks.getByRole("listitem").first()).toContainText("Chuyến 310 trễ 35 phút");
  await expect(tasks.getByRole("link", { name: "Xem chuyến" })).toHaveAttribute("href", `/trips/show/${tripId(310)}`);
  await expect(tasks.getByRole("link", { name: "Bổ sung" })).toHaveAttribute("href", `/loads/edit/${loadId(1026)}`);
  await expect(tasks.getByText("Võ Thành Đạt chưa chấm ra ca")).toBeVisible();

  const trips = page.getByRole("region", { name: "Chuyến hôm nay" });
  await expect(trips.getByRole("row", { name: /^310/ })).toContainText("Biên Hòa đến Mỹ Tho");
  await expect(trips.getByRole("row", { name: /^310/ })).toContainText("đầy 52%");
  await expect(trips.getByRole("row", { name: /^312/ })).toContainText("Chưa đi");

  await expect(page.getByRole("region", { name: "Sự cố đang mở" })).toContainText("Rách bao 2 kiện khi bốc hàng");
  await expect(page.getByRole("region", { name: "Lịch xe hôm nay" }).getByRole("link", { name: "Đề xuất: đơn 1025" })).toBeVisible();
  await expectNoRawTranslationKeys(page);
  expect(calls.filter((call) => !call.startsWith("GET"))).toEqual([]);

  await tasks.getByRole("link", { name: "Duyệt xe" }).click();
  await expect(page).toHaveURL(new RegExp(`/tms/dispatch\\?shipment=${loadId(1024)}`));
});

test("báo cáo: số liệu trong tháng, tuyến chưa có chi phí không bị ghi là lãi, đổi được sang bảng", async ({ page }) => {
  const calls = await openApp(page, address, { api: overviewApi() });
  await expect(page.getByRole("region", { name: "Chuyến hôm nay" })).toBeVisible();
  // Chưa mở Báo cáo thì chưa hỏi báo cáo nào, và Tổng quan không còn tab.
  expect(calls.filter((call) => call.includes("/api/reports/"))).toEqual([]);
  await expect(page.getByRole("tab")).toHaveCount(0);

  await page.getByRole("menuitem", { name: "Báo cáo" }).click();
  await expect(page).toHaveURL(/\/reports$/);
  await expect(page.getByRole("link").filter({ hasText: "Lãi gộp" })).toContainText("114 triệu");
  await expect(page.getByRole("link").filter({ hasText: "Nợ quá hạn" })).toContainText("trên 313 triệu phải thu");

  const lanes = page.getByRole("region", { name: "Tuyến có lãi nhất" });
  await expect(lanes.getByRole("row").nth(1)).toContainText("Bình Dương đến Cần Thơ");
  await expect(lanes.getByRole("row", { name: /Bà Rịa/ })).toContainText("Chưa có chi phí");

  const trend = page.getByRole("region", { name: /^Doanh thu và chi phí/ });
  await trend.getByText("Bảng", { exact: true }).click();
  await expect(trend.getByRole("row").nth(6)).toContainText("486");
  await expectNoRawTranslationKeys(page);

  await page.getByRole("button", { name: "Xuất báo cáo" }).click();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("menuitem", { name: /^Tuyến có lãi nhất/ }).click()]);
  expect(file.suggestedFilename()).toMatch(/^tuyen-co-lai_.*\.csv$/);
});

test("người không được đọc chuyến, tài xế hay báo cáo thì không thấy phần đó và màn không gọi các API đó", async ({ page }) => {
  const calls = await openApp(page, address, { api: overviewApi(), roles: ["DISPATCHER"] });
  await expect(page.getByRole("region", { name: "Tài xế hôm nay" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Điều phối" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Báo cáo" })).toHaveCount(0);

  const accountant = await page.context().newPage();
  const accountantCalls = await openApp(accountant, address, { api: overviewApi(), roles: ["ACCOUNTANT"] });
  await expect(accountant.getByRole("region", { name: "Đơn chưa có xe" })).toBeVisible();
  for (const name of ["Chuyến hôm nay", "Tài xế hôm nay", "Giấy tờ đến hạn", "Lịch xe hôm nay"]) {
    await expect(accountant.getByRole("region", { name })).toHaveCount(0);
  }
  expect(accountantCalls.filter((call) => /\/api\/(trips|drivers)/.test(call))).toEqual([]);
  expect(calls.filter((call) => call.includes("/api/reports/"))).toEqual([]);
});

test("link cũ của tab Kinh doanh mở trang Báo cáo; không có quyền thì ở lại Tổng quan và không gọi báo cáo", async ({ page }) => {
  await openApp(page, `${address}?tab=business`, { api: overviewApi() });
  await expect(page).toHaveURL(/\/reports$/);

  const dispatcher = await page.context().newPage();
  const calls = await openApp(dispatcher, `${address}?tab=business`, { api: overviewApi(), roles: ["DISPATCHER"] });
  await expect(dispatcher.getByRole("region", { name: "Chuyến hôm nay" })).toBeVisible();
  await dispatcher.goto("/reports");
  await expect(dispatcher.getByText(/không có quyền/i).first()).toBeVisible();
  expect(calls.filter((call) => call.includes("/api/reports/"))).toEqual([]);
});

test("một nguồn hỏng chỉ làm thẻ đó báo lỗi, bấm thử lại thì có dữ liệu", async ({ page }) => {
  let isDown = true;
  const api = overviewApi();
  const loads = api["GET /api/loads/dispatch-board/unassigned"] as (request: unknown) => unknown;
  await openApp(page, address, {
    api: { ...api, "GET /api/loads/dispatch-board/unassigned": (request) => (isDown ? failure(500) : loads(request)) },
  });

  const waiting = page.getByRole("region", { name: "Đơn chưa có xe" });
  await expect(waiting.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("region", { name: "Việc cần làm" }).getByText(/có thể thiếu/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Chuyến hôm nay" }).getByRole("row", { name: /^310/ })).toBeVisible();

  isDown = false;
  await waiting.getByRole("button", { name: "Thử lại" }).click();
  await expect(waiting.getByRole("link", { name: "1024" })).toBeVisible();
});

test("công ty mới chưa có dữ liệu: mỗi thẻ nói rõ là chưa có, không báo lỗi", async ({ page }) => {
  await openApp(page, address, { api: emptyOverviewApi() });
  await expect(page.getByText("Hôm nay chưa có việc gấp")).toBeVisible();
  await expect(page.getByText("Hôm nay chưa có chuyến nào.")).toBeVisible();
  await expect(page.getByText("Chưa có xe nào.")).toHaveCount(2);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expectNoRawTranslationKeys(page);
});

test("máy không vẽ được bản đồ vẫn đọc được từng xe đang ở đâu", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      return /webgl/i.test(kind) ? null : Reflect.apply(getContext, this, [kind, ...args]);
    } as typeof getContext;
  });
  await openApp(page, address, { api: overviewApi() });
  const vehicles = page.getByRole("list", { name: "Xe và địa điểm" });
  await expect(vehicles.getByRole("listitem")).toHaveCount(7);
  await expect(vehicles.getByRole("listitem").first()).toContainText("51D-117.03Trần Quốc Bảo, đang tới Mỹ Tho");
});

test("mọi thẻ nằm gọn trong màn, không đè nhau, ở các cỡ màn", async ({ page }) => {
  await openApp(page, address, { api: overviewApi() });
  for (const path of [address, "/reports"]) {
    if (path !== address) await page.goto(path);
    await page.setViewportSize({ width: 1920, height: 900 });
    await expect(page.getByRole("region", { name: path === address ? "Hoạt động gần đây" : /^Tuyến có lãi/ })).toBeVisible();
    for (const width of [1920, 1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const boxes = await page.locator(".overview-card").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
      boxes.forEach((a, index) => {
        for (const b of boxes.slice(index + 1)) {
          expect(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1).toBe(true);
        }
      });
    }
  }
});

test("dùng được bằng bàn phím và nhìn rõ đang đứng ở đâu", async ({ page }) => {
  await openApp(page, address, { api: overviewApi() });
  const task = page.getByRole("region", { name: "Việc cần làm" }).getByRole("link", { name: "Xem chuyến" });
  await expect(task).toBeVisible();
  await page.keyboard.press("Tab");
  await task.focus();
  const { outlineStyle, outlineWidth } = await task.evaluate((element) => getComputedStyle(element));
  expect(outlineStyle).toBe("solid");
  expect(Number.parseFloat(outlineWidth)).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(tripId(310)));
});
