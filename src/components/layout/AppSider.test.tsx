/** Menu trái: thứ tự nhóm, ẩn theo quyền, mục đang mở, số đếm, thu gọn và ngăn trên màn hẹp. */
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeAll, describe, expect, it, vi } from "vitest";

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
import type { NavBadgesMap } from "@/hooks/layout/useNavLiveBadges";
import { initializeAppI18n } from "@/locales";
import { canJwtRolesAccess } from "@/providers/access-control-provider/roleMatrix";
import { foundationResourcePageRoutes } from "@/resources/apiResources";
import type { JwtRole } from "@/types/roles/roles.types";

let i18n: I18nInstance;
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

const renderSider = ({
  allowedKeys = EVERY_KEY,
  liveBadges = {},
  narrow = false,
  path = "/tms",
}: {
  allowedKeys?: ReadonlySet<string>;
  liveBadges?: NavBadgesMap;
  narrow?: boolean;
  path?: string;
} = {}) => {
  const onClose = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <I18nextProvider i18n={i18n}>
        <AppSider allowedKeys={allowedKeys} liveBadges={liveBadges} narrow={narrow} onClose={onClose} open />
        <Location />
      </I18nextProvider>
    </MemoryRouter>,
  );
  return { onClose };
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
      ["Vận hành", "Đơn hàng", "Điều phối", "Chuyến xe", "Bản đồ xe"],
      ["Đội xe", "Xe", "Tài xế", "Kho bãi", "Chấm công", "Giấy tờ đến hạn"],
      ["Khách hàng"],
      ["Tài chính", "Hóa đơn", "Thanh toán", "Lợi nhuận"],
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
    ["/loads/edit/48291", "Đơn hàng"],
    ["/terminals", "Kho bãi"],
    ["/drivers/attendance", "Chấm công"],
    ["/drivers/7", "Tài xế"],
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
    expect(screen.queryByTestId("live-badge-zone:operations")).not.toBeInTheDocument();
    expect(screen.getByTestId("live-badge-zone:fleet")).toHaveTextContent("4");
    fireEvent.click(screen.getByRole("menuitem", { name: /^Đội xe/ }));
    expect(screen.getByTestId("live-badge-app:driver-expiring")).toHaveTextContent("4");
    expect(screen.queryByTestId("live-badge-zone:fleet")).not.toBeInTheDocument();
  });

  it("rộng 220, thu gọn còn 56 bằng nút ở đáy", () => {
    renderSider();
    const sider = document.querySelector(".app-sider");
    expect(sider).toHaveStyle({ width: "220px" });
    fireEvent.click(screen.getByRole("button", { name: "Thu gọn thanh điều hướng" }));
    expect(sider).toHaveStyle({ width: "56px" });
    expect(screen.getByRole("button", { name: "Mở rộng thanh điều hướng" })).toHaveAttribute("aria-expanded", "false");
  });

  it("màn hẹp: menu nằm trong ngăn và đóng lại sau khi chọn mục", () => {
    const { onClose } = renderSider({ narrow: true });
    const drawer = screen.getByRole("dialog");
    expect(document.querySelector(".app-sider")).not.toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole("menuitem", { name: "Khách hàng" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("location")).toHaveTextContent("/customers");
  });
});
