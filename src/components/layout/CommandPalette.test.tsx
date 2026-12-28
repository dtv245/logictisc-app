/** Ô tìm nhanh: tìm màn hình ngay, tìm dữ liệu qua API thật của Refine, bàn phím, lỗi và quyền. */
import { Refine, type DataProvider } from "@refinedev/core";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CommandPalette } from "@/components/layout/CommandPalette";
import { ALL_NAV_ITEMS } from "@/components/layout/navVisibility";
import type { NavBadgesMap } from "@/hooks/layout/useNavLiveBadges";
import { initializeAppI18n } from "@/locales";

const RECORDS: Record<string, Record<string, unknown>[]> = {
  loads: [{ id: "l1", number: 48291, name: "Dĩ An đi Cần Thơ", status: "IN_TRANSIT", customerName: "Minh Phát" }],
  trips: [{ id: "t1", number: 312, name: "CX-0312", status: "ACTIVE", truckNumber: "TRK-02" }],
  trucks: [{ id: "k1", number: "TRK-02", licensePlate: "51D-117.03", status: "AVAILABLE" }],
};
const getList = vi.fn();

let i18n: I18nInstance;
beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});
beforeEach(() => {
  getList.mockReset().mockImplementation(async ({ resource }) => ({
    data: RECORDS[resource],
    total: RECORDS[resource].length,
  }));
});

const Location = () => <output data-testid="location">{useLocation().pathname}</output>;
const EVERY_KEY = new Set(ALL_NAV_ITEMS.map((item) => item.key));

const renderPalette = (allowedKeys: ReadonlySet<string> = EVERY_KEY, liveBadges?: NavBadgesMap) => {
  const onClose = vi.fn();
  render(
    <MemoryRouter>
      <I18nextProvider i18n={i18n}>
        <Refine dataProvider={{ getList } as unknown as DataProvider} options={{ disableTelemetry: true }}>
          <CommandPalette allowedKeys={allowedKeys} liveBadges={liveBadges} onClose={onClose} open />
          <Location />
        </Refine>
      </I18nextProvider>
    </MemoryRouter>,
  );
  return { onClose, input: screen.getByRole("combobox") };
};
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });

describe("CommandPalette", () => {
  it("lúc mở hiện các màn hình được phép xem và chưa gọi API", () => {
    renderPalette(new Set(["app:tms-dispatch", "app:pay-policies"]), { "app:tms-dispatch": { count: 8, tooltipKey: "navigation.badges.suggestions" } });
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Điều phối8",
      "Chính sách lương tài xế",
    ]);
    expect(getList).not.toHaveBeenCalled();
  });

  it("tìm màn hình bằng chữ không dấu hoặc bằng địa chỉ", () => {
    const { input } = renderPalette(new Set(["app:tms-dispatch", "res:customers"]));
    type(input, "dieu phoi");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    type(input, "/customers");
    expect(screen.getByRole("option")).toHaveTextContent("Khách hàng");
  });

  it("tìm đơn, chuyến và xe qua tham số search, hiện nhãn trạng thái", async () => {
    const { input } = renderPalette();
    type(input, " 51D ");
    const loads = within(await screen.findByRole("group", { name: "Đơn hàng" }));
    expect(loads.getByRole("option")).toHaveTextContent("Dĩ An đi Cần Thơ#48291 · Minh PhátĐang vận chuyển");
    expect(within(screen.getByRole("group", { name: "Chuyến xe" })).getByRole("option")).toHaveTextContent("CX-0312#312 · TRK-02Đã phát lệnh");
    expect(within(screen.getByRole("group", { name: "Xe" })).getByRole("option")).toHaveTextContent("51D-117.03TRK-02Sẵn sàng");
    expect(getList).toHaveBeenCalledTimes(3);
    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({
        resource: "trucks",
        filters: [{ field: "search", operator: "contains", value: "51D" }],
        pagination: expect.objectContaining({ pageSize: 5 }),
      }),
    );
  });

  it("không gọi API của loại mà người dùng không được xem", async () => {
    const { input } = renderPalette(new Set(["res:trucks"]));
    type(input, "51D");
    expect(await screen.findByRole("group", { name: "Xe" })).toBeInTheDocument();
    expect(getList).toHaveBeenCalledTimes(1);
  });

  it("chọn bằng phím mũi tên và Enter", async () => {
    const { input, onClose } = renderPalette(new Set(["res:loads", "res:trucks"]));
    type(input, "51D");
    await screen.findByRole("group", { name: "Xe" });
    await screen.findByRole("group", { name: "Đơn hàng" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const truck = screen.getByRole("option", { selected: true });
    expect(truck).toHaveTextContent("51D-117.03");
    expect(input).toHaveAttribute("aria-activedescendant", truck.id);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("location")).toHaveTextContent("/trucks/show/k1");
  });

  it("báo không thấy khi mọi nơi đều trống", async () => {
    getList.mockResolvedValue({ data: [], total: 0 });
    const { input } = renderPalette();
    type(input, "zzzz");
    expect(screen.queryByText("Không tìm thấy kết quả phù hợp")).not.toBeInTheDocument();
    expect(await screen.findByText("Không tìm thấy kết quả phù hợp")).toBeInTheDocument();
  });

  it("một API lỗi thì vẫn hiện kết quả còn lại và cho thử lại", async () => {
    getList.mockImplementation(async ({ resource }) => {
      if (resource === "loads") throw new Error("boom");
      return { data: RECORDS[resource], total: 1 };
    });
    const { input } = renderPalette();
    type(input, "51D");
    expect(await screen.findByText("Chưa tìm được trong dữ liệu. Bấm thử lại.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Xe" })).toBeInTheDocument();
    getList.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    await waitFor(() => expect(getList).toHaveBeenCalledTimes(1));
    expect(getList).toHaveBeenCalledWith(expect.objectContaining({ resource: "loads" }));
  });
});
