/** Menu trái: thứ tự nhóm, ẩn theo quyền, mục đang mở, số đếm, thu gọn và ngăn trên màn hẹp. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED } from "@/api/payroll/payroll.api";
import { AppSider } from "@/components/layout/AppSider";
import { isNavGroup, NAV_ENTRIES } from "@/config/navigation";
import {
  ALL_NAV_ITEMS,
  filterVisibleEntries,
} from "@/components/layout/navVisibility";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { JWT_ROLES } from "@/constants/roles";
import { routes } from "@/constants/routes";
import type { NotificationFeed } from "@/components/layout/useNotificationFeed";
import type { NavBadgesMap } from "@/hooks/layout/useNavLiveBadges";
import { initializeAppI18n } from "@/locales";
import { canJwtRolesAccess } from "@/providers/access-control-provider/roleMatrix";
import { foundationResourcePageRoutes } from "@/resources/apiResources";
import type { JwtRole } from "@/types/roles/roles.types";

vi.mock("@/components/layout/AccountMenu", () => ({
  AccountMenu: () => <button aria-label="Menu tài khoản" type="button" />,
}));
vi.mock("@/components/layout/NotificationHeaderIcon", () => ({
  NotificationHeaderIcon: () => <button aria-label="Thông báo" type="button" />,
}));

let i18n: I18nInstance;
beforeEach(() => window.localStorage.clear());
beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

const EVERY_KEY = new Set(ALL_NAV_ITEMS.map((item) => item.key));
const keysOfRole = (role: JwtRole) =>
  new Set(
    ALL_NAV_ITEMS.filter(({ permission, resource }) =>
      permission
        ? canJwtRolesAccess([role], permission.resource, permission.action)
        : !resource || canJwtRolesAccess([role], resource, "list"),
    ).map((item) => item.key),
  );

const Location = () => <output data-testid="location">{useLocation().pathname}</output>;

/** Các bài xem chữ và nhóm trong menu thì mở menu rộng 220; `collapsed` là lúc mới vào app. */
const renderSider = ({
  allowedKeys = EVERY_KEY,
  collapsed = false,
  insideLark = false,
  liveBadges = {},
  narrow = false,
  path = "/tms",
}: {
  allowedKeys?: ReadonlySet<string>;
  collapsed?: boolean;
  insideLark?: boolean;
  liveBadges?: NavBadgesMap;
  narrow?: boolean;
  path?: string;
} = {}) => {
  const onClose = vi.fn();
  const onOpenSearch = vi.fn();
  if (!collapsed) window.localStorage.setItem("logistics_sider", "open");
  render(
    <MemoryRouter initialEntries={[path]}>
      <I18nextProvider i18n={i18n}>
        <AppSider
          allowedKeys={allowedKeys}
          feed={{} as NotificationFeed}
          insideLark={insideLark}
          liveBadges={liveBadges}
          narrow={narrow}
          onClose={onClose}
          onOpenSearch={onOpenSearch}
          open
        />
        <Location />
      </I18nextProvider>
    </MemoryRouter>,
  );
  return { onClose, onOpenSearch };
};
const menuItem = (name: string) => screen.getByRole("menuitem", { name });

describe("AppSider", () => {
  it("xếp nhóm và mục theo đúng thứ tự của bản thiết kế", () => {
    const labels = NAV_ENTRIES.map((entry) => [
      i18n.t(entry.labelKey),
      ...(isNavGroup(entry) ? entry.items.map((item) => i18n.t(item.labelKey)) : []),
    ]);
    expect(labels).toEqual([
      ["Tổng quan"],
      ["Điều phối"],
      ["Đơn hàng"],
      ["Chuyến xe"],
      ["Đội xe", "Xe", "Kho bãi"],
      ["Tài xế", "Danh sách tài xế", "Chấm công", "Giấy tờ đến hạn"],
      ["Khách hàng"],
      ["Tài chính", "Hóa đơn", "Thanh toán", "Lợi nhuận"],
      ["Báo cáo"],
      ["Lương tài xế", "Quyết toán", "Bảng lương"],
      ["Tài liệu"],
      ["Cài đặt", "Giao diện và ngôn ngữ", "Kết nối Lark", "AI"],
    ]);
  });

  it("chỉ dẫn tới địa chỉ mà AppRouter có mở", () => {
    const mountedRoutes = new Set<string>([
      ...foundationResourcePageRoutes.map(({ path }) => path),
      routes.tmsFlow.root,
      routes.tmsFlow.dispatch,
      routes.tmsFlow.liveTracking,
      routes.profitability,
      routes.reports,
      routes.resources.settlements.list,
      routes.resources.settlements.policies,
      routes.payroll,
      routes.settings,
      routes.aiSettings,
      routes.larkSettings,
      driverProfileRoutes.expiring,
      ...(PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED ? [routes.payrollReconciliation] : []),
    ]);
    expect(ALL_NAV_ITEMS.map((item) => item.route).filter((route) => !mountedRoutes.has(route))).toEqual([]);
  });

  it.each([
    ["/tms", "Tổng quan"],
    ["/tms/dispatch", "Điều phối"],
    ["/tms/live-tracking", "Điều phối"],
    ["/loads/edit/48291", "Đơn hàng"],
    ["/terminals", "Kho bãi"],
    ["/drivers/attendance", "Chấm công"],
    ["/drivers/7", "Danh sách tài xế"],
    ["/reports", "Báo cáo"],
    ["/settlements/policies", "Quyết toán"],
    ["/payroll/reconciliation", "Bảng lương"],
    ["/settings", "Giao diện và ngôn ngữ"],
    ["/settings/ai", "AI"],
  ])("mở %s thì chọn mục %s và mở sẵn nhóm của nó", (path, name) => {
    renderSider({ path });
    expect(menuItem(name)).toHaveAttribute("aria-current", "page");
    expect(menuItem(name)).toHaveClass("ant-menu-item-selected");
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  it("bấm mục thì sang trang của mục đó", () => {
    renderSider();
    fireEvent.click(menuItem("Chuyến xe"));
    expect(screen.getByTestId("location")).toHaveTextContent("/trips");
    expect(menuItem("Chuyến xe")).toHaveAttribute("aria-current", "page");
  });

  it.each(JWT_ROLES)("%s chỉ thấy mục được quyền, nhóm rỗng thì ẩn cả nhóm", (role: JwtRole) => {
    const allowedKeys = keysOfRole(role);
    renderSider({ allowedKeys });
    for (const entry of NAV_ENTRIES) {
      const visible = isNavGroup(entry)
        ? entry.items.some((item) => allowedKeys.has(item.key))
        : allowedKeys.has(entry.key);
      expect(
        Boolean(document.querySelector(`[data-menu-id$="${entry.key}"]`)),
        `${role}: ${entry.key}`,
      ).toBe(visible);
    }
    const shown = filterVisibleEntries(allowedKeys).flatMap((entry) =>
      isNavGroup(entry) ? entry.items : [entry],
    );
    expect(shown.every((item) => allowedKeys.has(item.key))).toBe(true);
  });

  it("nhóm đang đóng hiện tổng số việc, mở ra thì số nằm ở từng mục", () => {
    renderSider({ liveBadges: {
      "app:tms-dispatch": { count: 3, tooltipKey: "navigation.badges.suggestions" },
      "app:driver-expiring": { count: 4, tooltipKey: "navigation.badges.expiringPapers" },
    } });
    expect(screen.getByTestId("live-badge-app:tms-dispatch")).toHaveTextContent("3");
    expect(screen.getByTestId("live-badge-zone:drivers")).toHaveTextContent("4");
    fireEvent.click(screen.getByRole("menuitem", { name: /^Tài xế/ }));
    expect(screen.getByTestId("live-badge-app:driver-expiring")).toHaveTextContent("4");
    expect(screen.queryByTestId("live-badge-zone:drivers")).not.toBeInTheDocument();
  });

  it("mới vào thì rộng 64, mở rộng 220 bằng nút ở đáy và nhớ cho lần sau", () => {
    renderSider({ collapsed: true });
    const sider = document.querySelector(".app-sider");
    expect(sider).toHaveStyle({ width: "64px" });
    fireEvent.click(screen.getByRole("button", { name: "Mở rộng thanh điều hướng" }));
    expect(sider).toHaveStyle({ width: "220px" });
    expect(screen.getByRole("button", { name: "Thu gọn thanh điều hướng" })).toHaveAttribute("aria-expanded", "true");
    expect(window.localStorage.getItem("logistics_sider")).toBe("open");
  });

  it("thu gọn: mục vẫn có tên, số việc nằm trên biểu tượng, nhóm mở bảng con khi bấm", async () => {
    renderSider({
      collapsed: true,
      liveBadges: {
        "app:tms-dispatch": { count: 3, tooltipKey: "navigation.badges.suggestions" },
        "app:driver-expiring": { count: 4, tooltipKey: "navigation.badges.expiringPapers" },
      },
      path: "/drivers/attendance",
    });
    expect(menuItem("Đơn hàng")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /^Điều phối, 3/ })).toBeInTheDocument();
    expect(screen.getByTestId("live-badge-app:tms-dispatch")).toHaveTextContent("3");
    expect(screen.getByTestId("live-badge-zone:drivers")).toHaveTextContent("4");

    expect(screen.queryByRole("menuitem", { name: "Chấm công" })).not.toBeInTheDocument();
    const driverGroup = screen.getByRole("menuitem", { name: /^Tài xế/ });
    fireEvent.click(driverGroup);
    expect(await screen.findByRole("menuitem", { name: "Chấm công" })).toHaveAttribute("aria-current", "page");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(driverGroup).toHaveAttribute("aria-expanded", "false");
    expect(driverGroup).toHaveFocus();
    fireEvent.click(driverGroup);
    expect(await screen.findByRole("menuitem", { name: "Chấm công" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(menuItem("Danh sách tài xế"));
    expect(screen.getByTestId("location")).toHaveTextContent("/drivers");
  });

  it("thu gọn: rê chuột vào nhóm thì hiện tên", async () => {
    renderSider({ collapsed: true });
    fireEvent.mouseEnter(document.querySelector('[data-menu-id$="zone:fleet"] .app-sider__icon') as Element);
    await waitFor(() => expect(screen.getByRole("tooltip")).toHaveTextContent("Đội xe"));
  });

  it("trong Lark không có logo, chuông và tài khoản", () => {
    renderSider({ insideLark: true });
    expect(document.querySelector(".app-brand")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Thông báo" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Menu tài khoản" })).not.toBeInTheDocument();
  });

  it("màn hẹp: menu, ô tìm, chuông và tài khoản nằm trong ngăn; chọn mục thì ngăn đóng", () => {
    const { onClose, onOpenSearch } = renderSider({ narrow: true });
    const drawer = screen.getByRole("dialog");
    expect(within(drawer).getByRole("button", { name: "Thông báo" })).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "Menu tài khoản" })).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole("button", { name: /Tìm đơn, chuyến, biển số/ }));
    expect(onOpenSearch).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".app-sider")).not.toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole("menuitem", { name: "Khách hàng" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("location")).toHaveTextContent("/customers");
  });
});
