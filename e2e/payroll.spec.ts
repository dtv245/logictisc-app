import { expect, test, type Page } from "@playwright/test";

import { openApp } from "./fixtures/appApi";
import { payrollApi, payrollId, payrollRun, payslipId } from "./fixtures/payrollApi";

const confirm = async (page: Page, name: string) => {
  await page.getByRole("button", { name }).click();
  await page.getByRole("dialog").getByRole("button", { name }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
};

test("bảng lương: lập từ quyết toán đã khóa, gửi duyệt, duyệt, khóa sổ rồi hẹn và gửi lệnh chi trả", async ({ page }) => {
  await openApp(page, "/payroll", { api: payrollApi() });
  await page.getByLabel("Kỳ lương").click();
  await page.locator(".ant-select-dropdown:visible").getByText("01/11/2026 đến 30/11/2026").click();
  await page.getByRole("checkbox", { name: "Select all" }).or(page.locator("thead input[type=checkbox]")).first().check();
  await expect(page.getByText("Đã chọn 6 quyết toán, cộng 39.552.000")).toBeVisible();
  await confirm(page, "Tính lương");
  await expect(page).toHaveURL(new RegExp(`/payroll/${payrollId}$`));
  await expect(page.getByRole("heading", { name: "Bảng lương tháng 11/2026" })).toBeVisible();

  await confirm(page, "Gửi duyệt");
  await confirm(page, "Duyệt bảng lương");
  await confirm(page, "Khóa sổ");
  await expect(page.getByText("Có chỗ sai thì ghi khoản điều chỉnh vào kỳ sau.")).toBeVisible();

  await page.getByRole("button", { name: "Nguyễn Văn An" }).or(page.getByText("Nguyễn Văn An")).first().click();
  const drawer = page.getByRole("dialog", { name: /Phiếu lương Nguyễn Văn An/ });
  await expect(drawer.getByTestId("payslip-net")).toContainText("6.212.000");
  await drawer.getByRole("button", { name: "Hẹn chi trả" }).click();
  const schedule = page.getByRole("dialog", { name: "Hẹn chi trả" });
  await schedule.getByLabel("Cách trả").click();
  await page.locator(".ant-select-dropdown:visible").getByText("Chuyển khoản").click();
  await schedule.getByLabel("Ngân hàng hoặc cổng chi trả").fill("Vietcombank");
  await schedule.getByLabel("Số tài khoản hoặc mã người nhận").fill("0071000123456");
  await schedule.getByRole("button", { name: "Hẹn chi trả" }).click();
  await expect(drawer.getByText("Đã hẹn", { exact: true })).toBeVisible();
  await drawer.getByRole("button", { name: "Gửi lệnh chi trả" }).click();
  await page.getByRole("dialog", { name: "Gửi lệnh chi trả" }).getByRole("button", { name: "Gửi lệnh chi trả" }).click();
  await expect(drawer.getByText("Đang xử lý")).toBeVisible();
  await expect(drawer.getByText("••••8842", { exact: false })).toBeVisible();
});

test("bảng lương: mở lại bảng đã xem trên máy này và dán địa chỉ từ máy khác", async ({ page }) => {
  const calls = await openApp(page, "/payroll", { api: payrollApi() });
  await expect(page.getByText("Chưa mở bảng lương nào trên máy này.")).toBeVisible();
  await page.getByLabel("Dán địa chỉ hoặc mã bảng lương").fill("bảng tháng 11");
  await page.getByRole("button", { name: "Mở", exact: true }).click();
  await expect(page.getByText("Chưa đúng địa chỉ hoặc mã bảng lương")).toBeVisible();
  await page.getByLabel("Dán địa chỉ hoặc mã bảng lương").fill(`https://app.example/payroll/${payrollId}`);
  await page.getByRole("button", { name: "Mở", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Bảng lương tháng 11/2026" })).toBeVisible();

  await page.getByRole("button", { name: "Quay lại" }).click();
  await expect(page.getByRole("link", { name: "Bảng lương tháng 11/2026" })).toBeVisible();
  expect(calls.filter((call) => call.startsWith("GET /api/payroll/runs?"))).toHaveLength(0);
});

test("phiếu lương: mở từ bảng đã khóa, chưa khóa thì chưa tải được", async ({ page }) => {
  await openApp(page, `/payroll/${payrollId}`, { api: payrollApi() });
  await page.getByText("Nguyễn Văn An").click();
  await expect(page.getByRole("button", { name: "Tải phiếu PDF" })).toBeDisabled();

  await openApp(page, `/payroll/${payrollId}`, { api: payrollApi(payrollRun("LOCKED")) });
  await page.getByText("Nguyễn Văn An").click();
  await page.getByRole("button", { name: "Mở phiếu lương" }).click();
  await expect(page).toHaveURL(new RegExp(`/payslips/${payslipId}$`));
  await expect(page.getByRole("heading", { name: "Phiếu lương Nguyễn Văn An" })).toBeVisible();
});
