import { expect, test, type Page } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { createOrderApi, ordersApi, type CreatedOrder } from "./fixtures/ordersApi";

const open = async (page: Page, options: { itemsFail?: boolean } = {}) => {
  const sent: CreatedOrder = {};
  const calls = await openApp(page, "/loads/create", { api: createOrderApi(sent, options) });
  await expect(page.getByTestId("load-create-page")).toBeVisible({ timeout: 15_000 });
  return { calls, sent };
};

const choose = async (page: Page, label: string, option: string) => {
  const field = page.getByLabel(label);
  await field.click();
  // Danh sách của ô trước có thể còn đang đóng lại, nên chỉ tìm trong danh sách của ô này.
  const list = await field.getAttribute("aria-controls");
  await page.locator(`.ant-select-dropdown:has([id="${list}"])`).getByTitle(option).click();
};

const fillTime = async (page: Page, label: string, value: string) => {
  await page.getByLabel(label).fill(value);
  await page.keyboard.press("Enter");
};

const fillOrder = async (page: Page) => {
  await choose(page, "Khách hàng", "Minh Phát");
  await choose(page, "Điểm lấy hàng", "Sóng Thần");
  await choose(page, "Điểm giao hàng", "Cái Răng");
  await fillTime(page, "Ngày giờ lấy", "25/12/2027 13:00");
  await fillTime(page, "Ngày giờ giao", "25/12/2027 18:00");
  await page.getByLabel("Mô tả hàng").fill("Nước giải khát");
  await page.getByLabel("Số kiện").fill("4");
  await page.getByLabel("Kg mỗi kiện").fill("800");
  await page.getByLabel("m³ mỗi kiện").fill("1.8");
  await expect(page.getByLabel("Cước theo bảng giá")).toHaveValue("6.800.000", { timeout: 15_000 });
};

test("bấm lưu khi còn trống: báo ngay dưới từng ô và không gửi gì", async ({ page }) => {
  const { calls } = await open(page);
  await expect(page.getByTestId("load-save-dispatch")).toBeDisabled();
  await page.getByTestId("load-save-next").click();
  await expect(page.getByText("Chọn khách hàng.")).toBeVisible();
  await expect(page.getByText("Chọn điểm lấy hàng hoặc nhập đủ địa chỉ.")).toBeVisible();
  await expect(page.getByText("Chọn ngày giờ lấy.")).toBeVisible();
  expect(calls.filter((call) => call.startsWith("POST /api/loads"))).toEqual([]);
});

for (const width of [1440, 390])
  test(`ngăn tạo đơn rộng ${width}: dòng báo lỗi không đè lên nhãn và nút bên dưới`, async ({ page }) => {
    await page.setViewportSize({ width, height: 2200 });
    await openApp(page, "/loads", { api: { ...ordersApi(), ...createOrderApi() } });
    await page.locator(".app-header").getByText("Tạo đơn hàng").click();
    const drawer = page.getByRole("dialog", { name: "Tạo đơn hàng" });
    await drawer.getByRole("button", { name: "Tạo đơn" }).click();
    await expect(drawer.getByText("Chọn điểm lấy hàng hoặc nhập đủ địa chỉ.")).toBeVisible();

    const overlaps = () => drawer.evaluate((root) => {
      const blocks = [...root.querySelectorAll<HTMLElement>(
        ".ant-drawer-body :is(.ant-form-item-explain-error, .ant-form-item-label label, .ant-btn, .ant-collapse-header)",
      )].filter((block) => block.offsetParent);
      return blocks.flatMap((first, index) => blocks.slice(index + 1).filter((second) => {
        const [a, b] = [first.getBoundingClientRect(), second.getBoundingClientRect()];
        const isNested = first.contains(second) || second.contains(first);
        return !isNested && a.left < b.right && b.left < a.right && a.top < b.bottom - 3 && b.top < a.bottom - 3;
      }).map((second) => `${first.textContent} / ${second.textContent}`));
    });
    await expect.poll(overlaps).toEqual([]);
  });

test("đủ thông tin thì lưu và sang thẳng màn Điều phối với đúng đơn vừa tạo", async ({ page }) => {
  const { sent } = await open(page);
  await fillOrder(page);
  await expect(page.locator('[data-testid^="load-ready-"][data-ready="true"]')).toHaveCount(5);
  await page.getByTestId("load-save-dispatch").click();
  await expect(page).toHaveURL(/\/tms\/dispatch\?.*000000001028/, { timeout: 15_000 });

  // Backend nhận lbs, ft³ và dấu vết của báo giá.
  expect(sent.load).toMatchObject({
    name: "Dĩ An → Cái Răng", deliveryCostAmount: 6_800_000, deliveryCostCurrency: "VND", weightLbs: 7054.79,
    pricing: { source: "QUOTE", quoteResultHash: "res-hash", quoteInputHash: "in-hash", pricingDate: "2027-12-25" },
  });
  for (const field of ["items", "weightKg", "volumeM3", "distanceKm"]) expect(sent.load).not.toHaveProperty(field);
  expect(sent.items?.items).toEqual([
    expect.objectContaining({ description: "Nước giải khát", quantity: 4, unit: "PALLET", weightLbs: 7054.79 }),
  ]);
});

test("còn dòng hàng thiếu số kg thì chưa mở điều phối, vẫn lưu và nhập được đơn tiếp theo", async ({ page }) => {
  await open(page);
  await fillOrder(page);
  await page.getByTestId("load-goods-add").click();
  await page.getByLabel("Mô tả hàng").nth(1).fill("Tủ trưng bày");
  await expect(page.getByTestId("load-ready-weight")).toHaveText("Thiếu số kg của Tủ trưng bày");
  await expect(page.getByTestId("load-save-dispatch")).toBeDisabled();

  await page.getByTestId("load-save-next").click();
  await expect(page.getByTestId("load-created-banner")).toContainText("Đã tạo đơn 1028", { timeout: 15_000 });
  await expect(page.getByLabel("Mô tả hàng")).toHaveValue("");
  await expect(page.getByTestId("load-created-dispatch")).toHaveAttribute("href", /\/tms\/dispatch\?.*000000001028/);
});

test("tạo được đơn nhưng lỗi dòng hàng: nói rõ và dẫn về đơn, không bảo là đã xong", async ({ page }) => {
  await open(page, { itemsFail: true });
  await fillOrder(page);
  await page.getByTestId("load-save-dispatch").click();
  await expect(page.getByTestId("load-created-banner")).toContainText("Chưa lưu được các dòng hàng", { timeout: 15_000 });
  await expect(page.getByTestId("load-created-open")).toHaveAttribute("href", /\/loads\/show\/.*000000001028/);
  await expect(page.getByTestId("load-created-dispatch")).toHaveCount(0);
});

test("đang nhập dở mà tải lại trang thì dùng tiếp được bản nháp", async ({ page }) => {
  await open(page);
  await page.getByLabel("Ghi chú cho tài xế").fill("Gọi kho trước 30 phút");
  await expect(page.getByText(/Bản nháp tự lưu lúc/)).toBeVisible();
  page.on("dialog", (dialog) => void dialog.accept());
  await page.reload();
  await page.getByTestId("load-draft-banner").getByRole("button", { name: "Nhập tiếp" }).click();
  await expect(page.getByLabel("Ghi chú cho tài xế")).toHaveValue("Gọi kho trước 30 phút");
});

test("giờ lấy hàng ngoài giờ mở cửa của kho: nhắc dưới ô giờ, đổi giờ thì hết nhắc", async ({ page }) => {
  await open(page);
  await choose(page, "Điểm lấy hàng", "Sóng Thần");
  await fillTime(page, "Ngày giờ lấy", "25/12/2027 23:00");
  const warning = page.getByText(/mở cửa 06:00 đến 22:00\. Giờ hẹn nằm ngoài giờ này\./);
  await expect(warning).toBeVisible();
  await fillTime(page, "Ngày giờ lấy", "25/12/2027 13:00");
  await expect(warning).toHaveCount(0);
});
