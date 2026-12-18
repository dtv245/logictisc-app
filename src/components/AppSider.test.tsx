/**
 * Unit tests cho AppSider — Thanh taskbar điều hướng Icon Rail phẳng liên tục.
 */

import { AppSider } from "@/components/AppSider";
import {
  NAV_RAIL_SECTIONS,
  NAV_ZONES,
} from "@/components/navigation/navConfig";
import { canJwtRolesAccess } from "@/providers/access-control-provider/roleMatrix";
import { type JwtRole } from "@/types/roles/roles.types";
import { JWT_ROLES } from "@/constants/roles";
import { foundationResourcePageRoutes } from "@/pages/resourceRegistry";
import { PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED } from "@/api/payroll/payroll.api";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { routes } from "@/constants/routes";
import { initializeAppI18n } from "@/locales";
import { ThemedLayoutContextProvider } from "@refinedev/antd";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { i18n as I18nInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/useCurrentUser", () => ({
  useCurrentUser: () => ({
    data: { name: "Admin User", email: "admin@logisticsx.com" },
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/useLogoutUser", () => ({
  useLogoutUser: () => ({ logoutUser: vi.fn(), isLoading: false }),
}));

vi.mock("@/hooks/useSwitchTenant", () => ({
  useSwitchTenant: () => ({ switchTenant: vi.fn(), isLoading: false }),
}));

const mockLiveBadges = vi.fn(() => ({}));
vi.mock("@/hooks/useNavLiveBadges", () => ({
  useNavLiveBadges: () => mockLiveBadges(),
}));

vi.mock("@/components/notifications/NotificationHeaderIcon", () => ({
  NotificationHeaderIcon: () => <button aria-label="Thông báo" />,
}));

const mockCanFn = vi.fn(async () => ({ can: true }));
vi.mock("@refinedev/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@refinedev/core")>();
  return {
    ...actual,
    useCanWithoutCache: () => ({
      can: mockCanFn,
    }),
  };
});

let i18n: I18nInstance;

beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

beforeEach(() => {
  mockCanFn.mockImplementation(async () => ({ can: true }));
  mockLiveBadges.mockReturnValue({});
});

const renderSider = (initialRoute = "/tms", collapsed = true) => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <I18nextProvider i18n={i18n}>
        <ThemedLayoutContextProvider initialSiderCollapsed={collapsed}>
          <AppSider />
        </ThemedLayoutContextProvider>
      </I18nextProvider>
    </MemoryRouter>,
  );
};

describe("AppSider — Thanh Icon Rail điều hướng liên tục", () => {
  it("render thanh sidebar 64px với các route runtime đã hỗ trợ", async () => {
    const { container } = renderSider();

    const sider = container.querySelector(".app-sider");
    expect(sider).toBeInTheDocument();
    expect(sider).toHaveClass("ant-layout-sider-collapsed");
    expect(sider).toHaveStyle({ width: "64px" });
    expect(sider?.querySelector(".app-sider__content--compact")).toBeInTheDocument();

    // Các mục runtime có thể nhận biết bằng tên truy cập của Menu.
    await waitFor(() => {
      expect(screen.getByLabelText("Tổng quan")).toBeInTheDocument();
      expect(screen.getByLabelText("Điều phối")).toBeInTheDocument();
      expect(screen.getByLabelText("Duyệt AI")).toBeInTheDocument();
      expect(screen.getByLabelText("Theo dõi xe")).toBeInTheDocument();
      expect(screen.getByLabelText("Đơn hàng (Loads)")).toBeInTheDocument();
      expect(screen.getByLabelText("Chuyến xe")).toBeInTheDocument();
      expect(screen.getByLabelText("Xe tải")).toBeInTheDocument();
      expect(screen.getByLabelText("Hóa đơn & Thu chi")).toBeInTheDocument();
      expect(screen.getByLabelText("Lương & Quyết toán")).toBeInTheDocument();
      expect(screen.getByLabelText("Khác")).toBeInTheDocument();
    });

    // Các màn phụ nằm trong flyout "Khác" để rail không còn nút +N.
    fireEvent.click(screen.getByLabelText("Khác"));
    await waitFor(() => {
      // Popup items expose their label as text, not aria-label.
      expect(screen.getByText("Bến bãi (Terminals)")).toBeInTheDocument();
      expect(screen.getByText("Khách hàng")).toBeInTheDocument();
      expect(screen.getByText("Tài xế")).toBeInTheDocument();
      expect(screen.getByText("Hồ sơ & tài liệu")).toBeInTheDocument();
    });
  });

  it("không đưa các route chưa đăng ký vào navigation", () => {
    const routesInNavigation = NAV_ZONES.flatMap((entry) =>
      "items" in entry ? entry.items.map((item) => item.route) : [entry.route],
    );

    expect(routesInNavigation).toContain(routes.tmsFlow.dispatch);
    expect(routesInNavigation).toContain(routes.tmsFlow.root);
    expect(routesInNavigation).toContain(routes.tmsFlow.approvals);
    expect(routesInNavigation).toContain(routes.tmsFlow.liveTracking);
    expect(routesInNavigation).toContain(routes.resources.loads.list);
    expect(routesInNavigation).toContain(routes.resources.trips.list);
    expect(routesInNavigation).not.toContain(routes.resources.loadBoard.list);
    expect(routesInNavigation).not.toContain(routes.resources.accidents.list);
    expect(routesInNavigation).not.toContain(routes.resources.containers.list);
    expect(routesInNavigation).not.toContain(routes.resources.maintenance.list);
    expect(routesInNavigation).not.toContain(routes.resources.hosEld.list);
    expect(routesInNavigation).not.toContain(routes.resources.dvir.list);
    expect(routesInNavigation).not.toContain(routes.resources.products.list);
    expect(routesInNavigation.some((route) => route.startsWith("/expenses"))).toBe(false);
  });

  it("mọi mục điều hướng hiện tại đều có route được AppRouter mount", () => {
    const mountedRoutes = new Set([
      ...foundationResourcePageRoutes.map(({ path }) => path),
      routes.tmsFlow.root,
      routes.tmsFlow.dispatch,
      routes.tmsFlow.approvals,
      routes.tmsFlow.liveTracking,
      routes.profitability,
      routes.resources.settlements.list,
      routes.resources.settlements.policies,
      routes.payroll,
      driverProfileRoutes.expiring,
      ...(PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED ? [routes.payrollReconciliation] : []),
    ]);
    const navRoutes = NAV_ZONES.flatMap((entry) =>
      "items" in entry ? entry.items.map((item) => item.route) : [entry.route],
    );

    expect(navRoutes.filter((route) => !mountedRoutes.has(route)).sort()).toEqual([]);
  });

  it("highlight route hiện tại mà sidebar vẫn thu gọn", async () => {
    const { container } = renderSider("/tms");

    await screen.findByLabelText("Tổng quan");
    const activeItem = container.querySelector('[data-menu-id$="app:tms-dashboard"]');
    expect(activeItem).toHaveClass("ant-menu-item-selected");
    expect(activeItem).not.toHaveClass("app-sider__zone--active");
    expect(screen.getByLabelText("Tổng quan")).toHaveAttribute("aria-current", "page");
    expect(container.querySelector(".app-sider")).toHaveClass("ant-layout-sider-collapsed");
    expect(container.querySelector(".app-sider")).toHaveStyle({ width: "64px" });
  });

  it.each([
    ["/tms", "app:tms-dashboard", "Tổng quan"],
    [routes.tmsFlow.dispatch, "app:tms-dispatch", "Điều phối"],
    [routes.tmsFlow.approvals, "app:tms-approvals", "Duyệt AI"],
    [routes.tmsFlow.liveTracking, "app:tms-live-tracking", "Theo dõi xe"],
  ])("chọn đúng mục %s khi mở route trực tiếp", async (path, key, label) => {
    const { container } = renderSider(path);
    const item = await screen.findByLabelText(label);
    expect(item).toHaveAttribute("aria-current", "page");
    expect(container.querySelector(`[data-menu-id$="${key}"]`)).toHaveClass(
      "ant-menu-item-selected",
    );
  });

  it("chỉ hiển thị Duyệt AI khi người dùng có cả quyền TMS cha và quyền AI", async () => {
    mockCanFn.mockImplementation(async (permission?: { resource?: string }) => ({
      can: permission?.resource !== "loads",
    }));

    renderSider(routes.tmsFlow.approvals);
    await screen.findAllByRole("menuitem");
    expect(screen.queryByLabelText("Duyệt AI")).not.toBeInTheDocument();
  });

  it("không render thông báo trùng trong sidebar và toggle mở rộng, avatar mở menu tài khoản", async () => {
    const { container } = renderSider("/tms", true);
    expect(container.querySelector(".app-sider .app-sider__content--compact")).toBeInTheDocument();
    expect(container.querySelector(".anticon-menu-unfold")).not.toBeInTheDocument();
    expect(container.querySelector(".app-header button")).not.toBeInTheDocument();
    expect(container.querySelector(".app-header .ant-avatar")).not.toBeInTheDocument();

    expect(screen.queryByRole("button", { name: "Thông báo" })).not.toBeInTheDocument();
    const expandButton = screen.getByRole("button", { name: "Mở rộng thanh điều hướng" });
    fireEvent.click(expandButton);
    expect(screen.getByRole("button", { name: "Thu gọn thanh điều hướng" })).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector(".app-sider")).toHaveStyle({ width: "224px" });

    // Không còn nút đăng xuất riêng ở ngoài rail (chỉ có trong dropdown avatar)
    expect(screen.queryByRole("button", { name: "Đăng xuất" })).toBeNull();

    // Avatar nhấp mở dropdown Đổi công ty và Đăng xuất
    fireEvent.click(screen.getByRole("button", { name: "Menu tài khoản" }));
    expect(await screen.findByText("Đổi công ty")).toBeInTheDocument();
    expect(await screen.findByText("Đăng xuất")).toBeInTheDocument();
  });

  it("highlight nhóm Khác và hiển thị Bến bãi khi route đã được đăng ký", async () => {
    const { container } = renderSider("/terminals");
    const trigger = await screen.findByLabelText("Khác");
    expect(trigger).toHaveAttribute("aria-current", "page");

    fireEvent.click(trigger);
    expect(await screen.findByText("Bến bãi (Terminals)")).toBeInTheDocument();
    expect(container.querySelector('[data-menu-id$="zone:other"]')).toBeInTheDocument();
  });

  it("không còn bất kỳ phần tử app-sider__group nào và chỉ có 1 Menu cho các khu vực chính", async () => {
    const { container } = renderSider("/tms");
    await waitFor(() => {
      expect(screen.getByLabelText("Tổng quan")).toBeInTheDocument();
    });

    // Hoàn toàn không còn class thẻ nhóm .app-sider__group
    const groups = container.querySelectorAll(".app-sider__group");
    expect(groups.length).toBe(0);

    // Cột navigation chứa đúng 1 phần tử Menu Ant Design cho các khu vực chính
    const navMenus = container.querySelectorAll(".app-sider__navigation .ant-menu");
    expect(navMenus.length).toBe(1);
  });

  it("đánh dấu khu vực chứa route hiện tại kể cả route con như /loads/edit/:id", async () => {
    renderSider("/loads/edit/48291");
    await screen.findByLabelText("Đơn hàng (Loads)");
    expect(document.querySelector('[data-menu-id$="res:loads"]')).toHaveClass("ant-menu-item-selected");
    expect(screen.getByLabelText("Đơn hàng (Loads)")).toHaveAttribute("aria-current", "page");
  });

  it("mỗi icon khu vực có tên truy cập (aria-label) cho trợ năng", async () => {
    const { container } = renderSider("/tms");
    await waitFor(() => {
      expect(screen.getByLabelText("Tổng quan")).toBeInTheDocument();
    });

    const iconWrappers = container.querySelectorAll(".app-sider__icon-wrapper");
    expect(iconWrappers.length).toBeGreaterThan(0);
    iconWrappers.forEach((el) => {
      expect(el).toHaveAttribute("aria-label");
      expect(el.getAttribute("aria-label")).not.toBe("");
    });
  });

  it("khu vực bị từ chối quyền truy cập sẽ tự động ẩn khỏi thanh điều hướng", async () => {
    mockCanFn.mockImplementation(async (perm?: { resource?: string }) => {
      // Chặn toàn bộ quyền truy cập vào khu vực admin (drivers, documents)
      if (perm?.resource === "drivers" || perm?.resource === "documents") {
        return { can: false };
      }
      return { can: true };
    });

    renderSider("/tms");
    await waitFor(() => {
      expect(screen.getByLabelText("Tổng quan")).toBeInTheDocument();
    });

    expect(screen.queryByText("Quản trị")).toBeNull();
    expect(screen.queryByLabelText("Tài xế")).toBeNull();
    expect(screen.queryByLabelText("Hồ sơ & tài liệu")).toBeNull();
  });

  it.each(JWT_ROLES)("applies role-matrix visibility to every rail zone for %s", async (role: JwtRole) => {
    mockCanFn.mockImplementation(async (permission?: { resource?: string; action?: string }) => ({ can: canJwtRolesAccess([role], permission?.resource, permission?.action || "list") }));
    const { container } = renderSider();
    const anyVisible = NAV_ZONES.some((zone) =>
      ("items" in zone ? zone.items : [zone]).some((item) => {
        const required = [...(item.permission ? [item.permission] : []), ...(item.permissions ?? [])];
        if (required.length > 0) {
          return required.every((permission) => canJwtRolesAccess([role], permission.resource, permission.action));
        }
        return item.resource ? canJwtRolesAccess([role], item.resource, "list") : true;
      }),
    );
    if (anyVisible) {
      await waitFor(() => {
        expect(container.querySelectorAll(".ant-menu-item, .ant-menu-submenu").length).toBeGreaterThan(0);
      });
    }
    await waitFor(() => {
      for (const zone of NAV_ZONES) {
        const items = "items" in zone ? zone.items : [zone];
        const expectedVisible = items.some((item) => {
          const requiredPermissions = [
            ...(item.permission ? [item.permission] : []),
            ...(item.permissions ?? []),
          ];
          if (requiredPermissions.length > 0) {
            return requiredPermissions.every((permission) =>
              canJwtRolesAccess([role], permission.resource, permission.action),
            );
          }
          return item.resource ? canJwtRolesAccess([role], item.resource, "list") : true;
        });
        const node = container.querySelector(`[data-menu-id$="${zone.key}"]`);
        expect(Boolean(node), `${role}: ${zone.key}`).toBe(expectedVisible);
      }
    });
  });

  it("keeps other permitted entries when one permission lookup rejects", async () => {
    mockCanFn.mockImplementation(async (permission?: { resource?: string }) => {
      if (permission?.resource === "documents") throw new Error("permission lookup unavailable");
      return { can: true };
    });
    renderSider();
    fireEvent.click(await screen.findByLabelText("Khác"));
    expect(await screen.findByText("Khách hàng")).toBeInTheDocument();
    expect(screen.getByText("Tài xế")).toBeInTheDocument();
    expect(screen.queryByText("Hồ sơ & tài liệu")).not.toBeInTheDocument();
  });

  it("chia rail thành các khu vực nghiệp vụ và không còn nút gom +N", async () => {
    expect(NAV_RAIL_SECTIONS.map((section) => section.key)).toEqual([
      "tms",
      "operations",
      "finance",
      "payroll",
      "other",
    ]);
    expect(NAV_RAIL_SECTIONS[0].entries.map((entry) => entry.key)).toEqual([
      "app:tms-dashboard",
      "app:tms-dispatch",
      "app:tms-approvals",
      "app:tms-live-tracking",
    ]);
    expect(NAV_RAIL_SECTIONS[1].entries.map((entry) => entry.key)).toEqual([
      "res:loads",
      "res:trips",
      "res:trucks",
    ]);
    expect(NAV_RAIL_SECTIONS[2].entries.map((entry) => entry.key)).toEqual([
      "zone:finance",
    ]);
    expect(NAV_RAIL_SECTIONS[3].entries.map((entry) => entry.key)).toEqual([
      "zone:payroll",
    ]);
    expect(NAV_RAIL_SECTIONS[4].entries.map((entry) => entry.key)).toEqual([
      "zone:other",
    ]);

    const { container } = renderSider("/documents");
    await waitFor(() => {
      expect(screen.getByLabelText("Tổng quan")).toBeInTheDocument();
    });

    // Tiêu đề khu vực hiển thị trên rail thu gọn.
    for (const label of ["TMS", "Vận hành", "Tài chính", "Lương", "Khác"]) {
      expect(
        [...container.querySelectorAll(".ant-menu-item-group-title")].some(
          (node) => node.textContent === label,
        ),
        label,
      ).toBe(true);
    }

    // Không còn bộ gom chức năng phụ.
    expect(screen.queryByTestId("app-sider-overflow-count")).not.toBeInTheDocument();
    expect(container.querySelector(".app-sider__icon-wrapper--overflow")).not.toBeInTheDocument();

    // /documents nằm trong nhóm Khác -> trigger nhóm mang aria-current.
    expect(screen.getByLabelText("Khác")).toHaveAttribute("aria-current", "page");
  });

  it("hiển thị Live Badge khi mục có dữ liệu liveBadges", async () => {
    mockLiveBadges.mockReturnValue({
      "app:tms-approvals": { count: 3, status: "warning" },
    });

    renderSider("/tms");

    await waitFor(() => {
      const badge = screen.getByTestId("live-badge-app:tms-approvals");
      expect(badge).toBeInTheDocument();
      expect(badge.textContent).toBe("3");
    });
  });

  it("mở Command Palette khi click nút tìm kiếm nhanh trên rail", async () => {
    renderSider("/tms");

    const searchBtn = screen.getByLabelText("Tìm kiếm nhanh");
    expect(searchBtn).toBeInTheDocument();

    fireEvent.click(searchBtn);

    await waitFor(() => {
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });
  });
});
