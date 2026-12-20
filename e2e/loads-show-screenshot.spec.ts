import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { expectNoRawTranslationKeys } from "./fixtures/assertNoRawTranslationKeys";

const targetDir = process.env.SCREENSHOT_DIR || "after";
const FIXTURE = "/e2e/fixtures/loads-show-fixture.html";

async function open(page: Page, role = "ADMIN") {
  // Không gọi dịch vụ bản đồ thật trong test.
  await page.route(/api\.mapbox\.com|router\.project-osrm\.org/, (route) => route.abort());
  await page.goto(`${FIXTURE}?role=${role}`);
  await expect(page.getByTestId("load-show-title")).toBeVisible({ timeout: 15000 });
}

test("Load Show: overview, dispatch & route, progress, documents and financial tabs", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("load-show-title")).toContainText("#48291");
  await expect(page.getByTestId("load-hazmat-tag")).toBeVisible();
  await expect(page.getByTestId("load-progress")).toBeVisible();
  await expect(page.getByTestId("load-metric-distance")).toContainText("km");
  await expect(page.getByTestId("load-metric-trips")).toContainText("1");
  await expect(page.getByTestId("load-overview-pickup")).toContainText("12 Nguyễn Huệ");
  const items = page.getByTestId("load-items-card");
  await expect(items).toContainText("Gạo ST25 bao 50kg");
  await expect(items).toContainText("10.000 kg");
  await expect(items.getByTestId("load-items-edit")).toBeVisible();
  await expect(page.getByText("MINHPHAT", { exact: true })).toBeVisible();
  await expect(page.getByText(/Lê Thu Hà/)).toBeVisible();

  await page.getByRole("tab", { name: "Điều phối & hành trình" }).click();
  await expect(page.getByTestId("load-trip-info")).toContainText("#512");
  await expect(page.getByTestId("load-trip-info")).toContainText("51C-123.45");
  await expect(page.getByText("Nguyễn Văn An")).toBeVisible();
  await expect(page.getByText("Trần Minh Bảo")).toBeVisible();
  const stopRows = page.getByTestId("load-trip-stops").locator("tbody tr.ant-table-row");
  await expect(stopRows).toHaveCount(3);
  await expect(stopRows.first()).toContainText("12 Nguyễn Huệ");
  await expect(page.getByTestId("load-route-map")).toBeVisible();
  await expect(page.getByTestId("load-delivery-eta")).toContainText("Trễ 40 phút");
  await expect(page.getByTestId("load-trip-stops")).toContainText("Ước tính theo tuyến");
  await expect(page.getByTestId("load-detach-trip")).toBeDisabled();
  await page.getByTestId("stop-reorder").click();
  await expect(page.getByTestId("stop-move-up-2")).toBeEnabled();
  await page.getByTestId("load-trip-stops").getByRole("button", { name: "Hủy" }).click();

  await page.getByRole("tab", { name: "Tiến độ & lịch sử" }).click();
  await expect(page.getByText("Điều phối vào chuyến #512")).toBeVisible();

  await page.getByRole("tab", { name: "Sự cố" }).click();
  await expect(page.getByText("Kẹt xe trên cao tốc Pháp Vân")).toBeVisible();
  await expect(page.getByText("Kho gửi bản scan", { exact: false })).toBeVisible();
  await expect(page.getByTestId("load-exception-report")).toBeVisible();

  await page.getByRole("tab", { name: "Chứng từ" }).click();
  await expect(page.getByRole("tab", { name: "Chứng từ", selected: true })).toBeVisible();

  await expect(page.getByRole("tab", { name: "Tài chính" })).toBeVisible();
  await expectNoRawTranslationKeys(page);
});

test("Load Show hides financial and trip data from a role without those permissions", async ({ page }) => {
  await open(page, "DRIVER");
  await expect(page.getByRole("tab", { name: "Tài chính" })).toHaveCount(0);
  await page.getByRole("tab", { name: "Điều phối & hành trình" }).click();
  await expect(page.getByTestId("load-dispatch-forbidden")).toBeVisible();
  await expect(page.getByTestId("load-trip-info")).toHaveCount(0);
});

test("Load Show has no horizontal overflow on desktop, tablet and mobile", async ({ page }) => {
  await open(page);
  for (const tab of ["Tổng quan", "Điều phối & hành trình"]) {
    await page.getByRole("tab", { name: tab }).click();
    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: width <= 390 ? 844 : 900 });
      await page.waitForTimeout(250);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${tab} @ ${width}px`).toBe(true);
      await page.screenshot({
        path: path.join(process.cwd(), `test-results/screenshots/${targetDir}/load-detail-${tab === "Tổng quan" ? "overview" : "dispatch"}-${width}.png`),
        fullPage: true,
      });
    }
  }
});
