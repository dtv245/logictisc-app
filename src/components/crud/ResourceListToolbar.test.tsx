import { AntdLocaleProvider } from "@/components/layout/AntdLocaleProvider";
import { ResourceListToolbar } from "@/components/crud/ResourceListToolbar";
import { resolveFilterControls } from "@/lib/crud/resourceFilterControls";
import { initializeAppI18n } from "@/locales";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@refinedev/antd", () => ({
  useSelect: () => ({ selectProps: {} }),
}));

const TRUCK_CONTROLS = resolveFilterControls("trucks");

let i18n: I18nInstance;

beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

afterEach(() => {
  vi.useRealTimers();
});

const renderToolbar = (
  props: Partial<Parameters<typeof ResourceListToolbar>[0]> = {},
) => {
  const onFilterChange = vi.fn();
  const onFilterReset = vi.fn();
  const onFiltersApply = vi.fn();

  const utils = render(
    <I18nextProvider i18n={i18n}>
      <AntdLocaleProvider>
        <ResourceListToolbar
          controls={TRUCK_CONTROLS}
          filterValues={{}}
          onFilterChange={onFilterChange}
          onFilterReset={onFilterReset}
          onFiltersApply={onFiltersApply}
          resource="trucks"
          {...props}
        />
      </AntdLocaleProvider>
    </I18nextProvider>,
  );

  return { ...utils, onFilterChange, onFilterReset, onFiltersApply };
};

describe("ResourceListToolbar — Layout & Render", () => {
  it("nhãn nhìn thấy được gắn với từng ô lọc", () => {
    renderToolbar();

    expect(screen.getByRole("textbox", { name: "Tìm kiếm" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Trạng thái" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Loại thùng" })).toBeInTheDocument();
  });

  it("ô tìm dùng câu gợi ý riêng của màn khi có, không thì dùng câu chung", () => {
    const { unmount } = renderToolbar();
    expect(screen.getByPlaceholderText(i18n.t("trucks.searchHint"))).toBeInTheDocument();
    unmount();

    renderToolbar({
      controls: TRUCK_CONTROLS.map((control) =>
        control.kind === "search" ? { ...control, placeholderKey: undefined } : control),
    });
    expect(screen.getByPlaceholderText(i18n.t("filters.searchPlaceholder"))).toBeInTheDocument();
  });

  it("filter văn bản render Input thay vì EntityPicker với resource rỗng", () => {
    // `employees.status` là control `text`; trước đây toolbar dựng `EntityPicker`
    // cho nó với `resource=""`, khiến dataProvider ném `RESOURCE_NOT_CONFIGURED`.
    renderToolbar({
      controls: resolveFilterControls("employees").filter(({ field }) => field === "status"),
      resource: "employees",
    });

    expect(screen.getByRole("textbox", { name: "Trạng thái" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Trạng thái" })).toBeNull();
  });

  it("nút Đặt lại chỉ bấm được khi đang lọc", () => {
    const { onFilterReset, unmount } = renderToolbar();
    expect(screen.getByRole("button", { name: "Đặt lại" })).toBeDisabled();
    unmount();
    expect(onFilterReset).not.toHaveBeenCalled();

    const filtered = renderToolbar({ filterValues: { search: "29C" } });
    fireEvent.click(screen.getByRole("button", { name: "Đặt lại" }));
    expect(filtered.onFilterReset).toHaveBeenCalledTimes(1);
  });
});

describe("ResourceListToolbar — Ô tìm kiếm & Debounce 300ms", () => {
  it("gõ nhanh chỉ gọi onFilterChange 1 lần sau 300ms", () => {
    vi.useFakeTimers();
    const { onFilterChange } = renderToolbar();
    const input = screen.getByRole("textbox", { name: "Tìm kiếm" });

    fireEvent.change(input, { target: { value: "2" } });
    fireEvent.change(input, { target: { value: "29" } });
    fireEvent.change(input, { target: { value: "29C" } });

    expect(onFilterChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(onFilterChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onFilterChange).toHaveBeenCalledTimes(1);
    expect(onFilterChange).toHaveBeenCalledWith("search", "29C");
  });

  it("xoá ô tìm kiếm thì gọi undefined", () => {
    vi.useFakeTimers();
    const { onFilterChange } = renderToolbar({ filterValues: { search: "29C" } });
    const input = screen.getByRole("textbox", { name: "Tìm kiếm" });

    fireEvent.change(input, { target: { value: "" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onFilterChange).toHaveBeenCalledWith("search", undefined);
  });
});

describe("ResourceListToolbar — Phím tắt /", () => {
  it("focus ô tìm kiếm khi bấm phím / ở ngoài input", () => {
    renderToolbar();
    const input = screen.getByRole("textbox", { name: "Tìm kiếm" });
    expect(document.activeElement).not.toBe(input);

    fireEvent.keyDown(window, { key: "/" });
    expect(document.activeElement).toBe(input);
  });

  it("không cướp focus khi đang gõ trong một input khác", () => {
    renderToolbar();
    const otherInput = document.createElement("input");
    document.body.appendChild(otherInput);
    otherInput.focus();

    fireEvent.keyDown(window, { key: "/" });
    expect(document.activeElement).toBe(otherInput);

    document.body.removeChild(otherInput);
  });
});

describe("ResourceListToolbar — Active Filter Chips", () => {
  it("ẩn hoàn toàn dải chip khi không có filter nào", () => {
    renderToolbar({ filterValues: {} });
    expect(screen.queryByText("Đang lọc:")).toBeNull();
    expect(screen.queryByRole("button", { name: "Xoá bộ lọc" })).toBeNull();
  });

  it("hiển thị chip cho search và select, bấm x xoá từng chip, bấm Xoá bộ lọc reset hết", () => {
    const { onFilterChange, onFilterReset } = renderToolbar({
      filterValues: { search: "Hà Nội", status: "active", type: "FLATBED" },
    });

    expect(screen.getByText("Đang lọc:")).toBeInTheDocument();
    expect(screen.getByText('"Hà Nội"')).toBeInTheDocument();
    expect(screen.getByText("Loại thùng:")).toBeInTheDocument();
    expect(screen.getByText("Sàn phẳng", { selector: ".resource-list-toolbar__chip-value" })).toBeInTheDocument();
    expect(screen.getByText("Trạng thái:")).toBeInTheDocument();

    // Xoá 1 chip
    const removeIcons = screen.getAllByLabelText("Xóa");
    expect(removeIcons.length).toBeGreaterThan(0);
    fireEvent.click(removeIcons[0]);
    expect(onFilterChange).toHaveBeenCalledWith("search", undefined);

    // Xoá tất cả
    const clearAllBtn = screen.getByRole("button", { name: "Xoá bộ lọc" });
    fireEvent.click(clearAllBtn);
    expect(onFilterReset).toHaveBeenCalledTimes(1);
  });
});

describe("ResourceListToolbar — Mobile Filter Drawer", () => {
  it("mở Drawer khi bấm nút Bộ lọc, cho phép áp dụng, xóa bộ lọc và đóng Drawer", async () => {
    const { onFilterReset } = renderToolbar({
      filterValues: { status: "active" },
    });

    const filterBtn = screen.getByRole("button", { name: "Bộ lọc" });
    fireEvent.click(filterBtn);

    // Drawer hiển thị
    const drawer = document.querySelector(".resource-list-toolbar__drawer");
    expect(drawer).not.toBeNull();

    // Bấm Xóa bộ lọc trong footer Drawer
    const resetBtn = drawer!.querySelector(".resource-list-toolbar__drawer-reset-btn") as HTMLElement;
    expect(resetBtn).not.toBeNull();
    fireEvent.click(resetBtn);
    expect(onFilterReset).toHaveBeenCalledTimes(1);

    // Mở lại Drawer
    fireEvent.click(filterBtn);

    // Bấm Áp dụng trong footer Drawer
    const applyBtn = document.querySelector(
      ".resource-list-toolbar__drawer-apply-btn",
    ) as HTMLElement;
    expect(applyBtn).not.toBeNull();
    fireEvent.click(applyBtn);

    // Drawer đóng lại
    await waitFor(() => {
      expect(document.querySelector(".ant-drawer-open")).toBeNull();
    });
  });

  it("áp dụng nhiều bộ lọc trong một lượt, giá trị hiện bằng chữ của màn", async () => {
    const { onFilterChange, onFiltersApply } = renderToolbar({ controls: resolveFilterControls("drivers") });
    fireEvent.click(screen.getByRole("button", { name: "Bộ lọc" }));
    const drawer = document.querySelector(".resource-list-toolbar__drawer") as HTMLElement;

    const choose = async (label: string, option: string) => {
      fireEvent.mouseDown(within(drawer).getByRole("combobox", { name: label }));
      fireEvent.click(await screen.findByTitle(option));
    };
    await choose("Tình trạng", "Sẵn sàng");
    await choose("Nhân sự", "Đang làm việc");
    fireEvent.click(within(drawer).getByRole("button", { name: "Áp dụng" }));

    expect(onFiltersApply).toHaveBeenCalledTimes(1);
    expect(onFiltersApply).toHaveBeenCalledWith({ availability: "AVAILABLE", status: "ACTIVE" });
    expect(onFilterChange).not.toHaveBeenCalled();
  });
});
