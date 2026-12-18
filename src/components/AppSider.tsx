 
/**
 * AppSider — Thanh điều hướng bên trái dạng Icon Rail (64px) hiện đại, phẳng theo thiết kế hệ thống.
 *
 * Cấu trúc từ trên xuống (tất cả căn chính giữa theo trục ngang 32px của rail 64px):
 *   1. Logo thương hiệu: Ô vuông 40×40px bo góc 12px nền đen, dấu thương hiệu trắng.
 *   2. Cột icon điều hướng: MỘT cột liên tục (vùng bấm 44×44px, bo góc 12px, cách nhau 4px,
 *      icon 20×20px stroke 1.75), dùng một Menu duy nhất để phím mũi tên đi liền qua toàn cột:
 *        - Khu vực (Tài chính, Lương): bấm mở menu nổi (.app-sider-popup) chứa các màn hình con.
 *        - Mục lẻ (năm màn TMS đầu gồm Tổng quan, Điều phối, Duyệt AI, Theo dõi xe, Tối ưu tuyến;
 *          tiếp theo là Đơn hàng, Chuyến, Bến bãi, Xe, Khách hàng, Tài xế, Tài xế sắp hết hạn,
 *          Hồ sơ tài xế của tôi, Tài liệu): bấm là chuyển trang trực tiếp.
 *   3. Tiện ích thông báo: Chuông thông báo (khung 44×44px, bo 12px, icon 20×20px) kèm badge đỏ
 *      ở góc trên phải (top: 4px, right: 4px), đặt ngoài vùng cuộn để không bị cắt.
 *   4. Cụm tiện ích & hồ sơ ghim ở đáy:
 *      - Nút Trợ lý AI: Vùng bấm 44×44px bo 12px, bên trong là vòng tròn nền tối viền tím, icon Sparkles.
 *      - Avatar người dùng: Tròn 32px nằm chính giữa vùng bấm 44×44px, mở menu tài khoản
 *        (Cài đặt, Đổi công ty, Đăng xuất).
 *
 * Thứ tự theo đúng NAV_ZONES, sắp xếp theo luồng công việc thực tế:
 *   Tổng quan -> Điều phối -> Duyệt AI -> Theo dõi xe -> Tối ưu tuyến -> Đơn hàng -> Chuyến ->
 *   Bến bãi -> Xe -> Khách hàng -> Tài chính -> Lương -> Tài xế -> Tài xế sắp hết hạn ->
 *   Hồ sơ tài xế của tôi -> Tài liệu.
 */

import {
  useThemedLayoutContext,
  type RefineThemedLayoutV2SiderProps,
} from "@refinedev/antd";
import { useCanWithoutCache } from "@refinedev/core";
import {
  Avatar,
  Button,
  Drawer,
  Dropdown,
  Grid,
  Layout,
  Menu,
  Tooltip,
  type MenuProps,
} from "antd";
import type { TFunction } from "i18next";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useLogoutUser } from "@/hooks/useLogoutUser";
import { useNavLiveBadges, type NavBadgesMap } from "@/hooks/useNavLiveBadges";
import { useSwitchTenant } from "@/hooks/useSwitchTenant";
import { routes } from "@/constants/routes";
import { AppTitle } from "@/components/AppTitle";
import { CommandPalette } from "@/components/CommandPalette/CommandPalette";
import {
  LogoutNavIcon,
  SearchNavIcon,
  SettingsNavIcon,
  SwitchTenantNavIcon,
} from "@/components/navIcons";
import {
  isZoneGroup,
  NAV_RAIL_SECTIONS,
  NAV_ZONES,
  type NavZone,
  type NavZoneGroup,
  type NavZoneItem,
} from "@/components/navigation/navConfig";
import "./AppSider.scss";

type MenuItems = NonNullable<MenuProps["items"]>;

const TOOLTIP_ENTER_DELAY = 0.15;

/**
 * Dựng danh sách màn hình trong menu nổi của một khu vực.
 * Màn hình cùng sectionKey được gom dưới một tiêu đề, giữa các mục có đường kẻ.
 */
const buildZoneChildren = (
  zone: NavZoneGroup,
  t: TFunction,
  navigate: (route: string) => void,
  closeMenu: () => void,
  liveBadges?: NavBadgesMap,
): MenuItems => {
  const toLeaf = (item: NavZoneItem) => {
    const badge = liveBadges?.[item.key];
    return {
      key: item.key,
      icon: item.icon,
      label: (
        <span className="app-sider-popup__label-row">
          <span>{t(item.labelKey)}</span>
          {badge && badge.count !== undefined && badge.count > 0 && (
            <span
              className={`app-sider__live-badge app-sider__live-badge--inline app-sider__live-badge--${
                badge.status || "warning"
              }`}
            >
              {badge.count > 99 ? "99+" : badge.count}
            </span>
          )}
        </span>
      ),
      onClick: () => {
        closeMenu();
        navigate(item.route);
      },
    };
  };

  const sectionCount = new Set(
    zone.items
      .map((item) => item.sectionKey)
      .filter((key): key is string => Boolean(key)),
  ).size;

  if (sectionCount < 2) {
    return zone.items.map(toLeaf);
  }

  const children: MenuItems = [];
  const buckets = new Map<string, MenuItems>();

  for (const item of zone.items) {
    if (!item.sectionKey) {
      children.push(toLeaf(item));
      continue;
    }

    let bucket = buckets.get(item.sectionKey);
    if (!bucket) {
      bucket = [];
      buckets.set(item.sectionKey, bucket);
      if (children.length > 0) {
        children.push({
          type: "divider",
          key: `${zone.key}:divider:${item.sectionKey}`,
        });
      }
      children.push({
        type: "group",
        key: `${zone.key}:section:${item.sectionKey}`,
        label: t(`navigation.sections.${item.sectionKey}`),
        children: bucket,
      });
    }
    bucket.push(toLeaf(item));
  }

  return children;
};

type ActiveMatch = { entryKey: string; item: NavZoneItem; matchLength: number };

type ScrollMaskState = "none" | "top" | "bottom" | "both";

export const AppSider: FC<RefineThemedLayoutV2SiderProps> = ({
  Title: TitleComponent,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const screens = Grid.useBreakpoint();
  const isMobile =
    screens.md === false &&
    typeof window !== "undefined" &&
    window.innerWidth < 768;
  const { mobileSiderOpen, setMobileSiderOpen, siderCollapsed, setSiderCollapsed } = useThemedLayoutContext();
  const closeMobileSider = useCallback(
    () => setMobileSiderOpen(false),
    [setMobileSiderOpen],
  );

  const { can } = useCanWithoutCache();
  const currentUser = useCurrentUser();
  const { logoutUser, isLoading: isLoggingOut } = useLogoutUser();
  const tenantSwitch = useSwitchTenant();

  const [allowedKeys, setAllowedKeys] = useState<ReadonlySet<string>>(
    new Set(),
  );

  // Trạng thái mở Command Palette (Ctrl + K)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const openCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);

  // Lắng nghe tổ hợp phím Ctrl + K / Cmd + K toàn cục
  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Live Badges (chỉ số thời gian thực)
  const liveBadges = useNavLiveBadges({ allowedKeys });

  // Quản lý trạng thái mở submenu để tự động ẩn tooltip khi menu nổi đang hiển thị
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const submenuTriggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const navScrollRef = useRef<HTMLElement | null>(null);
  const [scrollMask, setScrollMask] = useState<ScrollMaskState>("none");

  // Gom mọi chức năng (trong khu vực và mục lẻ) để kiểm tra quyền một lượt
  const allNavItems = useMemo(
    () =>
      NAV_ZONES.flatMap((entry) => (isZoneGroup(entry) ? entry.items : [entry])),
    [],
  );

  // Kiểm tra quyền hạn bất đồng bộ cho từng chức năng
  useEffect(() => {
    let active = true;

    void Promise.allSettled(
      allNavItems.map(async (item) => {
        const requiredPermissions = [
          ...(item.permission ? [item.permission] : []),
          ...(item.permissions ?? []),
        ];
        if (requiredPermissions.length > 0) {
          const results = await Promise.all(
            requiredPermissions.map((permission) =>
              can ? can(permission) : Promise.resolve({ can: true }),
            ),
          );
          return {
            key: item.key,
            allowed: results.every((result) => Boolean(result?.can)),
          };
        }
        if (item.resource) {
          const res = can
            ? await can({ action: "list", resource: item.resource })
            : { can: true };
          return { key: item.key, allowed: Boolean(res?.can) };
        }
        return { key: item.key, allowed: true };
      }),
    ).then((results) => {
      if (active) {
        const nextAllowed = new Set(
          results.flatMap((result) =>
            result.status === "fulfilled" && result.value.allowed
              ? [result.value.key]
              : [],
          ),
        );
        setAllowedKeys((prev) => {
          if (
            prev.size === nextAllowed.size &&
            [...prev].every((k) => nextAllowed.has(k))
          ) {
            return prev;
          }
          return nextAllowed;
        });
      }
    });

    return () => {
      active = false;
    };
  }, [can, allNavItems, currentUser.data]);

  // Lọc theo quyền: khu vực hết chức năng thì ẩn luôn, mục lẻ không có
  // quyền thì ẩn. Sections keep their business-area headers on the rail.
  const visibleSections = useMemo(
    () =>
      NAV_RAIL_SECTIONS.map((section) => ({
        ...section,
        entries: section.entries.flatMap<NavZone>((entry) => {
          if (isZoneGroup(entry)) {
            const items = entry.items.filter((item) =>
              allowedKeys.has(item.key),
            );
            return items.length > 0 ? [{ ...entry, items }] : [];
          }
          return allowedKeys.has(entry.key) ? [entry] : [];
        }),
      })).filter((section) => section.entries.length > 0),
    [allowedKeys],
  );

  const visibleEntries = useMemo(
    () => visibleSections.flatMap((section) => section.entries),
    [visibleSections],
  );

  // Xác định mục đang active (route dài nhất khớp pathname) và mục cha chứa nó
  const activeMatch = useMemo(() => {
    let best: ActiveMatch | undefined;
    for (const entry of visibleEntries) {
      const items = isZoneGroup(entry) ? entry.items : [entry];
      for (const item of items) {
        const matchingRoute = [item.route, item.activeRoute]
          .filter((route): route is string => route !== undefined)
          .filter(
            (route) =>
              pathname === route || pathname.startsWith(route + "/"),
          )
          .sort((left, right) => right.length - left.length)[0];
        if (
          matchingRoute &&
          (!best || matchingRoute.length > best.matchLength)
        ) {
          best = { entryKey: entry.key, item, matchLength: matchingRoute.length };
        }
      }
    }
    return best;
  }, [visibleEntries, pathname]);

  const activeEntryKey = activeMatch?.entryKey;

  // Cập nhật mask gradient cuộn
  const updateScrollMask = useCallback(() => {
    const navEl = navScrollRef.current;
    if (!navEl) return;
    const canScrollUp = navEl.scrollTop > 2;
    const canScrollDown =
      navEl.scrollHeight - navEl.clientHeight - navEl.scrollTop > 2;
    const nextMask: ScrollMaskState =
      canScrollUp && canScrollDown
        ? "both"
        : canScrollUp
          ? "top"
          : canScrollDown
            ? "bottom"
            : "none";
    setScrollMask((prev) => (prev === nextMask ? prev : nextMask));
  }, []);

  useEffect(() => {
    updateScrollMask();
    const navEl = navScrollRef.current;
    const contentEl = contentRef.current;
    if (!navEl) return;

    window.addEventListener("resize", updateScrollMask);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updateScrollMask())
        : null;
    resizeObserver?.observe(navEl);
    if (contentEl) {
      resizeObserver?.observe(contentEl);
    }

    return () => {
      window.removeEventListener("resize", updateScrollMask);
      resizeObserver?.disconnect();
    };
  }, [updateScrollMask, visibleSections.length]);

  // ContentRef is only used for the resize observer above.
  void contentRef;

  // Khi đổi route hoặc danh sách mục hiển thị thay đổi, tự động cuộn mục active vào tầm nhìn
  useEffect(() => {
    const navEl = navScrollRef.current;
    if (!navEl || !activeEntryKey) return;
    const activeNode = navEl.querySelector<HTMLElement>(
      '[aria-current="page"], .ant-menu-item-selected, .ant-menu-submenu-selected > .ant-menu-submenu-title',
    );
    const targetItem =
      activeNode?.closest<HTMLElement>(".ant-menu-item, .ant-menu-submenu-title") ??
      activeNode;
    if (targetItem && typeof targetItem.scrollIntoView === "function") {
      targetItem.scrollIntoView({ block: "nearest" });
    }
    updateScrollMask();
  }, [pathname, activeEntryKey, visibleEntries.length, updateScrollMask]);

  // Dựng menu items: mỗi khu vực nghiệp vụ là một group có tiêu đề riêng.
  // `selectedKeys` vẫn là nguồn sự thật duy nhất cho trạng thái active.
  const menuItems: MenuItems = useMemo(() => {
    const buildEntry = (entry: NavZone) => {
      const isActive = activeEntryKey === entry.key;
      const title = t(entry.labelKey);
      const badge = liveBadges[entry.key];

      if (!isZoneGroup(entry)) {
        return {
          key: entry.key,
          title: "",
          icon: (
            <Tooltip
              placement="right"
              mouseEnterDelay={TOOLTIP_ENTER_DELAY}
              title={badge?.tooltip ? `${title} (${badge.tooltip})` : title}
            >
              <span
                className="app-sider__icon-wrapper"
                aria-label={title}
                {...(isActive ? { "aria-current": "page" } : {})}
              >
                {entry.icon}
                {badge && badge.count !== undefined && badge.count > 0 && (
                  <span
                    className={`app-sider__live-badge app-sider__live-badge--${badge.status || "warning"}`}
                    data-testid={`live-badge-${entry.key}`}
                  >
                    {badge.count > 99 ? "99+" : badge.count}
                  </span>
                )}
              </span>
            </Tooltip>
          ),
          label: title,
          onClick: () => {
            setOpenKeys([]);
            closeMobileSider();
            navigate(entry.route);
          },
        };
      }

      const isSubmenuOpen = openKeys.includes(entry.key);
      const groupBadgeCount = entry.items.reduce(
        (acc, cur) => acc + (liveBadges[cur.key]?.count ?? 0),
        0,
      );

      return {
        key: entry.key,
        popupClassName: "app-sider-popup",
        icon: (
          <Tooltip
            placement="right"
            mouseEnterDelay={TOOLTIP_ENTER_DELAY}
            title={title}
            open={isSubmenuOpen ? false : undefined}
          >
            <span
              className="app-sider__icon-wrapper"
              aria-label={title}
              {...(isActive ? { "aria-current": "page" } : {})}
            >
              {entry.icon}
              {groupBadgeCount > 0 && (
                <span
                  className="app-sider__live-badge app-sider__live-badge--warning"
                  data-testid={`live-badge-${entry.key}`}
                >
                  {groupBadgeCount > 99 ? "99+" : groupBadgeCount}
                </span>
              )}
            </span>
          </Tooltip>
        ),
        label: title,
        children: buildZoneChildren(
          entry,
          t,
          navigate,
          closeMobileSider,
          liveBadges,
        ),
      };
    };

    return visibleSections.map((section) => ({
      key: `section:${section.key}`,
      type: "group" as const,
      label: t(section.labelKey),
      children: section.entries.map(buildEntry),
    }));
  }, [
    visibleSections,
    activeEntryKey,
    openKeys,
    liveBadges,
    t,
    navigate,
    closeMobileSider,
  ]);

  const navClassName = [
    "app-sider__navigation",
    scrollMask !== "none" ? `app-sider__navigation--mask-${scrollMask}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const renderContent = (mobile = false) => (
    <div
      ref={mobile ? undefined : contentRef}
      className={`app-sider__content ${mobile || !siderCollapsed ? "app-sider__content--mobile" : "app-sider__content--compact"}`}
    >
      {/* 1. Logo thương hiệu trên cùng: Chỉ hiển thị nhận diện, không phải nút AI chat */}
      <div className="app-sider__logo">
        <div className="app-sider__brand">
          {TitleComponent ? (
            <TitleComponent collapsed={mobile ? false : siderCollapsed} />
          ) : (
            <AppTitle collapsed={mobile ? false : siderCollapsed} />
          )}
        </div>
      </div>

      {/* 1.1 Nút tìm kiếm nhanh (Ctrl + K) */}
      <div className="app-sider__search-action">
        <Tooltip
          placement="right"
          mouseEnterDelay={TOOLTIP_ENTER_DELAY}
          title={t("navigation.commandPalette.tooltip", "Tìm kiếm nhanh (Ctrl + K)")}
        >
          <Button
            type="text"
            className="app-sider__search-btn"
            aria-label={t("navigation.commandPalette.title", "Tìm kiếm nhanh")}
            onClick={openCommandPalette}
          >
            <SearchNavIcon size={19} />
          </Button>
        </Tooltip>
      </div>

      {/* 2. Cột icon điều hướng liên tục (khu vực + mục lẻ), cuộn độc lập ẩn scrollbar */}
      <nav
        ref={mobile ? undefined : navScrollRef}
        className={mobile ? "app-sider__navigation app-sider__navigation--mobile" : navClassName}
        aria-label={t("navigation.drawerTitle")}
        onScroll={mobile ? undefined : updateScrollMask}
      >
        <Menu
          className="app-sider__menu"
          inlineCollapsed={mobile ? false : siderCollapsed}
          items={menuItems}
          mode="inline"
          openKeys={openKeys}
          onOpenChange={(nextKeys) => {
            const nextOpenKeys = nextKeys as string[];
            if (
              nextOpenKeys.length > openKeys.length &&
              document.activeElement instanceof HTMLElement
            ) {
              submenuTriggerRef.current = document.activeElement;
            } else if (
              nextOpenKeys.length < openKeys.length &&
              submenuTriggerRef.current
            ) {
              window.setTimeout(() => submenuTriggerRef.current?.focus(), 0);
            }
            setOpenKeys(nextOpenKeys);
          }}
          selectedKeys={activeMatch ? [activeMatch.item.key] : []}
          theme="light"
          triggerSubMenuAction="click"
        />
      </nav>

      {!mobile && <Button aria-expanded={!siderCollapsed} aria-label={siderCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"} className="app-sider__collapse-toggle" onClick={() => setSiderCollapsed(!siderCollapsed)} type="text">{siderCollapsed ? "›" : "‹"}</Button>}

      {/* 4. Avatar tài khoản và tiện ích tài khoản ghim ở đáy */}
      <div className="app-sider__footer">
        <Dropdown
          overlayClassName="app-sider-account-dropdown"
          placement="topLeft"
          trigger={["click"]}
          menu={{
            items: [
              {
                key: "settings",
                icon: <SettingsNavIcon size={18} />,
                label: <span>{t("settings.title")}</span>,
                onClick: () => navigate(routes.settings),
              },
              {
                key: "change-tenant",
                icon: <SwitchTenantNavIcon size={18} />,
                label: <span>{t("common.changeTenant")}</span>,
                disabled: tenantSwitch.isLoading,
                onClick: () => void tenantSwitch.switchTenant(),
              },
              {
                key: "logout",
                icon: <LogoutNavIcon size={18} />,
                label: <span>{t("common.logout")}</span>,
                disabled: isLoggingOut,
                onClick: () => void logoutUser(),
              },
            ],
          }}
        >
          <Button
            className="app-sider__account"
            type="text"
            aria-label={t("navigation.accountMenu")}
          >
            <Avatar size={32} src={currentUser.data?.avatar}>
              {currentUser.data?.name?.charAt(0)}
            </Avatar>
          </Button>
        </Dropdown>
      </div>
    </div>
  );

  return (
    <>
    <Layout.Sider
      className={`app-sider${!isMobile && !siderCollapsed ? " app-sider--expanded" : ""}`}
      collapsed={isMobile ? true : siderCollapsed}
      collapsedWidth={64}
      theme="light"
      trigger={null}
      width={224}
    >
      {renderContent()}
    </Layout.Sider>
      {isMobile && (
        <Drawer
          className="app-sider-mobile-drawer"
          id="app-sider-mobile-drawer"
          open={mobileSiderOpen}
          onClose={closeMobileSider}
          placement="left"
          width={280}
          closable={false}
          maskClosable
          keyboard
          styles={{ body: { padding: 0, height: "100%" } }}
        >
          {renderContent(true)}
        </Drawer>
      )}
      <CommandPalette
        open={isCommandPaletteOpen}
        onClose={closeCommandPalette}
        allowedKeys={allowedKeys}
        liveBadges={liveBadges}
      />
    </>
  );
};
