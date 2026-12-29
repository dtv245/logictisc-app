/** Khung app ở màn rộng và màn hẹp: thanh đầu trang, menu, tìm nhanh, quyền và tài khoản. */
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageTabs } from "@/components/ui/PageTabs";
import { initializeAppI18n } from "@/locales";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  logout: vi.fn(),
  switchTenant: vi.fn(),
  can: vi.fn<(permission?: { resource?: string }) => Promise<{ can: boolean }>>(),
}));
vi.mock("@/hooks/auth/useCurrentUser", () => ({
  useCurrentUser: () => ({ data: { name: "Nguyen Van Admin", email: "admin@logisticsx.com" } }),
}));
vi.mock("@/hooks/auth/useSwitchTenant", () => ({
  useSwitchTenant: () => ({ switchTenant: actions.switchTenant, isLoading: false }),
}));
vi.mock("@/hooks/auth/useLogoutUser", () => ({
  useLogoutUser: () => ({ logoutUser: actions.logout, isLoading: false }),
}));
vi.mock("@/components/layout/useNotificationFeed", () => ({
  useNotificationFeed: () => ({ isError: false, unreadLabel: 2 }),
}));
vi.mock("@/components/layout/NotificationHeaderIcon", () => ({
  NotificationHeaderIcon: () => <button aria-label="Thông báo" />,
}));
vi.mock("@refinedev/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@refinedev/core")>();
  return { ...actual, useCanWithoutCache: () => ({ can: actions.can }) };
});
vi.mock("@/hooks/layout/useRecordSearch", () => ({
  useRecordSearch: () => ({ groups: [], isSearching: false, retry: vi.fn() }),
}));
vi.mock("@/hooks/ai/useAiFeatures", () => ({
  useAiFeatures: () => ({ enabled: false, isLoading: false, isError: false }),
}));

let i18n: I18nInstance;
beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});
beforeEach(() => {
  actions.logout.mockClear();
  actions.switchTenant.mockClear();
  actions.can.mockReset().mockResolvedValue({ can: true });
});
const setViewport = (width: number) => {
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });
  act(() => window.dispatchEvent(new Event("resize")));
};
afterEach(() => setViewport(1200));

const openTab = vi.fn();
const Page = () => (
  <>
    <PageHeader
      extra={<button type="button">Xuất Excel</button>}
      primary={<button type="button">Tạo đơn</button>}
      summary="12 xe"
      tabs={
        <PageTabs
          activeKey="queue"
          items={[{ key: "queue", label: "Hàng chờ" }, { count: 5, key: "tracking", label: "Theo dõi" }]}
          label="Điều phối"
          onChange={openTab}
        />
      }
      title="Điều phối xe"
      updatedAt={new Date(2026, 11, 28, 9, 5).getTime()}
    />
    <p>Nội dung</p>
  </>
);

const renderShell = () => render(
  <MemoryRouter initialEntries={["/tms"]}>
    <I18nextProvider i18n={i18n}>
      <Routes><Route element={<AppLayout />}><Route element={<Page />} path="*" /></Route></Routes>
    </I18nextProvider>
  </MemoryRouter>,
);

describe("Khung app", () => {
  it.each([992, 1440])("rộng %ipx: tên trang, tab và nút của trang nằm trên thanh; logo, chuông, tài khoản ở menu trái", async (width) => {
    setViewport(width);
    const { container } = renderShell();
    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("heading", { name: "Điều phối xe" })).toBeInTheDocument();
    expect(header.getByText("12 xe")).toBeInTheDocument();
    expect(header.getByText("Cập nhật 09:05")).toBeInTheDocument();
    expect(header.getByRole("button", { name: "Xuất Excel" })).toBeInTheDocument();
    expect(header.getByRole("button", { name: "Tạo đơn" })).toBeInTheDocument();
    expect(header.getByRole("button", { name: "Tìm đơn, chuyến, biển số" })).toHaveTextContent("Ctrl K");
    expect(header.queryByRole("button", { name: "Thanh điều hướng" })).not.toBeInTheDocument();
    fireEvent.click(header.getByRole("tab", { name: "Theo dõi 5" }));
    expect(openTab).toHaveBeenCalledWith("tracking");

    expect(screen.getByRole("main", { name: "Điều phối xe" })).toHaveAttribute("id", "main-content");
    expect(within(screen.getByRole("main")).queryByRole("heading")).not.toBeInTheDocument();

    const sider = within(container.querySelector(".app-sider") as HTMLElement);
    expect(await sider.findByRole("menuitem", { name: "Tổng quan" })).toBeInTheDocument();
    expect(sider.getByRole("link")).toHaveAttribute("href", "/");
    expect(sider.getByRole("button", { name: "Thông báo" })).toBeInTheDocument();
    expect(sider.getByRole("button", { name: "Menu tài khoản" })).toBeInTheDocument();
  });

  it("rộng 390px: thanh còn tên trang, tab và nút chính; phần còn lại xuống đầu nội dung", () => {
    setViewport(390);
    renderShell();
    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("heading", { name: "Điều phối xe" })).toBeInTheDocument();
    expect(header.getByRole("tab", { name: "Hàng chờ" })).toBeInTheDocument();
    expect(header.getByRole("button", { name: "Tạo đơn" })).toBeInTheDocument();
    expect(header.queryByRole("button", { name: "Xuất Excel" })).not.toBeInTheDocument();
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("button", { name: "Xuất Excel" })).toBeInTheDocument();
    expect(main.getByText("12 xe")).toBeInTheDocument();
    expect(main.getByText("Cập nhật 09:05")).toBeInTheDocument();
  });

  it.each([320, 768, 991])("rộng %ipx: menu là ngăn mở bằng nút và đóng lại sau khi chọn trang", async (width) => {
    setViewport(width);
    const { container } = renderShell();
    expect(container.querySelector(".app-sider")).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "Thanh điều hướng" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);

    const drawer = await screen.findByRole("dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(await within(drawer).findByRole("menuitem", { name: "Điều phối" }));
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
  });

  it("mở bảng tìm bằng nút, đóng bằng Ctrl K", async () => {
    renderShell();
    fireEvent.click(screen.getByRole("button", { name: "Tìm đơn, chuyến, biển số" }));
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
    await waitFor(() => expect(document.querySelector(".command-palette-modal")).toHaveClass("ant-zoom-leave"));
  });

  it("mở bảng tìm bằng Ctrl K", async () => {
    renderShell();
    fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("một lần kiểm tra quyền bị lỗi thì chỉ ẩn mục đó", async () => {
    actions.can.mockImplementation(async (permission) => {
      if (permission?.resource === "documents") throw new Error("permission lookup unavailable");
      return { can: permission?.resource !== "customers" };
    });
    renderShell();
    expect(await screen.findByRole("menuitem", { name: "Tổng quan" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Cài đặt" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Tài liệu" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Khách hàng" })).not.toBeInTheDocument();
  });

  it("menu tài khoản đổi công ty và đăng xuất bằng thao tác có sẵn", async () => {
    renderShell();
    fireEvent.click(screen.getByRole("button", { name: "Menu tài khoản" }));
    fireEvent.click(await screen.findByText("Đổi công ty"));
    expect(actions.switchTenant).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Đăng xuất"));
    expect(actions.logout).toHaveBeenCalledTimes(1);
  });
});
