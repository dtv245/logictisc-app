/** Giấy tờ đến hạn: lọc theo mốc ngày và loại giấy, đường mở phần giấy tờ, trống và lỗi. */
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverProfileApi } from "@/api/drivers/driver-profile.api";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { ApiHttpError } from "@/lib/httpError";
import { DriverExpiringPage } from "@/pages/drivers/DriverExpiringPage";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";

vi.mock("@/api/drivers/driver-profile.api", () => ({ driverProfileApi: { listExpiring: vi.fn() } }));

const item = (extra: Partial<DriverExpiringItemView>): DriverExpiringItemView => ({
  daysUntilExpiry: 17, driverId: "driver-1", driverName: "Nguyễn Văn An", expiryDate: "2027-01-13", expiryStatus: "EXPIRING_SOON",
  itemId: "license-1", itemName: "GPLX", type: "LICENSE", ...extra,
});
const paged = (items: DriverExpiringItemView[], totalItems = items.length) => ({
  currentPage: 1, hasNext: false, items, pageSize: 10, totalItems, totalPages: 1,
});
const show = (query = "") =>
  renderWithRefine(<DriverExpiringPage />, {
    at: { path: driverProfileRoutes.expiring, url: `${driverProfileRoutes.expiring}${query}` },
  });
/** Các lượt gọi cho bảng; lượt chỉ để đếm có `pageSize: 1`. */
const tableQueries = () =>
  vi.mocked(driverProfileApi.listExpiring).mock.calls.map(([query]) => query).filter(({ pageSize }) => pageSize !== 1);

describe("DriverExpiringPage", () => {
  beforeEach(() => {
    vi.mocked(driverProfileApi.listExpiring).mockReset().mockImplementation(async ({ days, pageSize }) =>
      (pageSize === 1 ? paged([], Number(days)) : paged([
        item({ daysUntilExpiry: 0, type: "LICENSE_MEDICAL_CERTIFICATE" }), item({}),
      ])));
  });

  it("mặc định 30 ngày; bằng lái và giấy y tế của bằng lái là hai dòng", async () => {
    await show();

    expect(await screen.findByText("Hết hạn hôm nay")).toBeInTheDocument();
    expect(screen.getByText("Còn 17 ngày")).toBeInTheDocument();
    expect(screen.getByText("Giấy y tế của bằng lái")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Trong 30 ngày/ })).toHaveAttribute("aria-selected", "true");
    expect(tableQueries()).toEqual([{ days: 30, page: 1, pageSize: 10, type: undefined }]);
    for (const link of screen.getAllByRole("link", { name: "Cập nhật giấy tờ của Nguyễn Văn An" })) {
      expect(link).toHaveAttribute("href", "/drivers/show/driver-1?tab=papers");
    }
  });

  it("đổi mốc ngày thì về trang đầu", async () => {
    await show("?page=2&type=LICENSE");
    fireEvent.click(await screen.findByRole("tab", { name: /Trong 7 ngày/ }));

    await waitFor(() => expect(tableQueries().at(-1)).toEqual({ days: 7, page: 1, pageSize: 10, type: "LICENSE" }));
    expect(tableQueries()[0]).toEqual({ days: 30, page: 2, pageSize: 10, type: "LICENSE" });
  });

  it("không có giấy nào thì nói rõ mốc ngày đang xem", async () => {
    vi.mocked(driverProfileApi.listExpiring).mockResolvedValue(paged([]));
    await show("?days=90");

    expect(await screen.findByText("Không có giấy tờ nào đến hạn trong 90 ngày tới.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Xuất Excel" })).toBeDisabled();
  });

  it("tải lỗi thì có nút thử lại", async () => {
    vi.mocked(driverProfileApi.listExpiring).mockRejectedValue(
      new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 }));
    await show();

    const retry = await screen.findByRole("button", { name: "Thử lại" });
    vi.mocked(driverProfileApi.listExpiring).mockResolvedValue(paged([item({})]));
    fireEvent.click(retry);
    expect(await screen.findByText("Còn 17 ngày")).toBeInTheDocument();
  });
});
