import { expect, test, type Page } from "@playwright/test";

const FIXTURE = "/e2e/fixtures/load-create-fixture.html";
const DRAFT_KEY = "logisticsx.loadDraft.tenant-e2e.user-1";

/** Bản nháp bước 1 hợp lệ (đi qua localStorage để khỏi phụ thuộc ô chọn tỉnh/thành và geocoding). */
const draft = {
  savedAt: "2026-12-19T08:00:00.000Z",
  values: {
    name: "HCM → Hà Nội — hàng tiêu dùng",
    customerId: "cust-1",
    originAddressLine1: "12 Nguyễn Huệ", originAddressCity: "Quận 1", originAddressState: "Hồ Chí Minh",
    originAddressZipCode: "700000", originAddressCountry: "Việt Nam",
    originLocationLatitude: 10.7769, originLocationLongitude: 106.7009,
    destinationAddressLine1: "2 Tràng Tiền", destinationAddressCity: "Hoàn Kiếm", destinationAddressState: "Hà Nội",
    destinationAddressZipCode: "100000", destinationAddressCountry: "Việt Nam",
    destinationLocationLatitude: 21.0245, destinationLocationLongitude: 105.8572,
    requestedPickupDate: "2026-12-20T01:00:00.000Z",
    requestedDeliveryDate: "2026-12-22T09:00:00.000Z",
  },
};

const quote = {
  quoteKind: "ESTIMATE", ruleId: "rule-1", ruleVersion: 3, method: "PER_MILE", baseRate: 20000,
  minimumCharge: null, maximumCharge: null, pricingDate: "2026-12-20",
  route: { provider: "OSRM", distanceMeters: 1609344, durationSeconds: 72000, eligibleMiles: 1000 },
  lines: [{ componentType: "LINEHAUL", sourceId: "rule-1", description: "Linehaul", unroundedAmount: 20000000, amount: 20000000, currency: "VND" }],
  subtotal: 20000000, currency: "VND", currencyScale: 0, taxAvailability: "NOT_INCLUDED_SEPARATE_POLICY",
  roundingPolicyCode: "RatingPolicyV1", roundingPolicyVersion: 1, calculatedAt: "2026-12-19T08:00:00Z",
  inputHash: "in-hash", resultHash: "res-hash",
};

async function open(page: Page, { withDraft = true } = {}) {
  const quoteRequests: unknown[] = [];
  await page.route("**/api/rating/quote", async (route) => {
    quoteRequests.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
      success: true, code: "OK", message: "OK", data: quote, errors: [],
      meta: { timestamp: "2026-12-19T08:00:00Z", path: "/api/rating/quote", requestId: "e2e-quote" },
    }) });
  });
  // Không gọi dịch vụ bản đồ thật: tuyến đường phía client rơi về ước tính dự phòng.
  await page.route(/router\.project-osrm\.org|api\.mapbox\.com/, (route) => route.abort());
  if (withDraft) {
    await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [DRAFT_KEY, JSON.stringify(draft)] as const);
  }
  await page.goto(FIXTURE);
  await expect(page.getByTestId("load-form-steps")).toBeVisible({ timeout: 15000 });
  return quoteRequests;
}

test("wizard does not leave step 1 until the required fields are filled", async ({ page }) => {
  await open(page, { withDraft: false });
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page.getByTestId("load-step-0")).toBeVisible();
  await expect(page.locator(".ant-form-item-explain-error").first()).toBeVisible();
});

test("draft → cargo → server quote → confirm creates the Load with backend units and quote provenance", async ({ page }) => {
  const quoteRequests = await open(page);
  await page.getByTestId("load-draft-banner").getByRole("button", { name: "Khôi phục" }).click();

  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page.getByTestId("load-step-1")).toBeVisible();
  await page.getByTestId("load-step-1").getByLabel(/trọng lượng/i).fill("1000");

  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page.getByTestId("load-step-2")).toBeVisible();
  await expect(page.getByTestId("load-quote-total")).toContainText("20.000.000", { timeout: 15000 });

  expect(quoteRequests.at(-1)).toMatchObject({ customerId: "cust-1", pickupDate: "2026-12-20", currency: "VND" });

  await page.getByRole("button", { name: "Tạo đơn hàng" }).click();
  await expect(page.getByRole("dialog", { name: "Tạo đơn hàng thành công" })).toBeVisible({ timeout: 15000 });

  const payload = await page.evaluate(() => (window as unknown as { __createdLoadPayload: Record<string, unknown> }).__createdLoadPayload);
  expect(payload).toMatchObject({
    customerId: "cust-1",
    deliveryCostAmount: 20000000,
    deliveryCostCurrency: "VND",
    weightLbs: 2204.62,
    pricing: { source: "QUOTE", quoteResultHash: "res-hash", quoteInputHash: "in-hash", pricingDate: "2026-12-20" },
  });
  expect(payload).not.toHaveProperty("weightKg");
  expect(payload).not.toHaveProperty("pricingQuote");
  await expect(page.getByTestId("load-created-print")).toBeVisible();
});

test("optional cargo lines are saved to the new Load after it is created", async ({ page }) => {
  await open(page);
  await page.getByTestId("load-draft-banner").getByRole("button", { name: "Khôi phục" }).click();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  const step = page.getByTestId("load-step-1");
  await step.getByLabel(/trọng lượng/i).first().fill("1000");

  await step.getByText("Chi tiết từng dòng hàng (tùy chọn)").click();
  // Nút bên trong còn di chuyển khi khung đang trượt mở; bấm lúc đó sẽ trượt ra ngoài.
  await expect(step.locator(".ant-collapse-content")).not.toHaveClass(/ant-motion-collapse/);
  await step.getByTestId("load-item-add").click();
  await step.getByPlaceholder(/mô tả|description/i).first().fill("Gạo ST25 bao 50kg");
  await step.getByTestId("load-item-weight-0").fill("1200");
  await expect(step.getByTestId("load-items-weight-mismatch")).toBeVisible();
  await step.getByTestId("load-item-weight-0").fill("1000");
  await expect(step.getByTestId("load-items-weight-mismatch")).toHaveCount(0);

  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(page.getByTestId("load-step-2")).toBeVisible();
  await expect(page.getByTestId("load-quote-total")).toContainText("20.000.000", { timeout: 15000 });
  const confirm = page.getByRole("button", { name: "Tạo đơn hàng" });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.getByTestId("load-created-items-notice")).toContainText("Đã lưu 1 dòng hàng", { timeout: 15000 });

  const payload = await page.evaluate(() => (window as unknown as { __createdLoadPayload: Record<string, unknown> }).__createdLoadPayload);
  expect(payload).not.toHaveProperty("items");
  const calls = await page.evaluate(() => (window as unknown as { __customCalls: Array<{ url: string; method: string; payload: { items: Array<Record<string, unknown>> } }> }).__customCalls);
  const put = calls.find((call) => call.method === "put" && call.url.endsWith("/api/loads/load-new/items"));
  expect(put?.payload.items).toEqual([
    expect.objectContaining({ description: "Gạo ST25 bao 50kg", quantity: 1, unit: "PALLET", weightLbs: 2204.62, volumeCuft: null }),
  ]);
});
