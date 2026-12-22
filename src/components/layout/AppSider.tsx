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
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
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
import { AppTitle } from "@/components/layout/AppTitle";
import { CommandPalette } from "@/components/layout/CommandPalette";
import {
  LogoutNavIcon,
  SearchNavIcon,
  SettingsNavIcon,
  SwitchTenantNavIcon,
} from "@/components/layout/navIcons";
import {
  isZoneGroup,
  NAV_RAIL_SECTIONS,
  NAV_ZONES,
  type NavZone,
  type NavZoneGroup,
  type NavZoneItem,
} from "@/components/layout/navConfig";
import "./AppSider.scss";

type MenuItems = NonNullable<MenuProps["items"]>;
type ActiveMatch = { entryKey: string; item: NavZoneItem; matchLength: number };
type ScrollMaskState = "none" | "top" | "bottom" | "both";

const TOOLTIP_ENTER_DELAY = 0.15;

const ALL_NAV_ITEMS: readonly NavZoneItem[] = NAV_ZONES.flatMap((entry) =>
  isZoneGroup(entry) ? entry.items : [entry],
);

const formatBadgeCount = (count: number): string =>
  count > 99 ? "99+" : String(count);

const buildZoneChildren = (
  zone: NavZoneGroup,
  t: TFunction,
  onSelectRoute: (route: string) => void,
  liveBadges?: NavBadgesMap,
): MenuItems => {
  const toLeaf = (item: NavZoneItem) => {
    const badge = liveBadges?.[item.key];
    const hasCount = badge?.count !== undefined && badge.count > 0;

    return {
      key: item.key,
      icon: item.icon,
      label: (
        <span className="app-sider-popup__label-row">
          <span>{t(item.labelKey)}</span>
          {hasCount && badge?.count !== undefined ? (
            <span
              className={`app-sider__live-badge app-sider__live-badge--inline app-sider__live-badge--${
                badge.status || "warning"
              }`}
            >
              {formatBadgeCount(badge.count)}
            </span>
          ) : null}
        </span>
      ),
      onClick: () => onSelectRoute(item.route),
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

  const {
    mobileSiderOpen,
    setMobileSiderOpen,
    siderCollapsed,
    setSiderCollapsed,
  } = useThemedLayoutContext();

  const closeMobileSider = useCallback(
    () => setMobileSiderOpen(false),
    [setMobileSiderOpen],
  );

  const { can } = useCanWithoutCache();
  const currentUser = useCurrentUser();
  const { logoutUser, isLoading: isLoggingOut } = useLogoutUser();
  const tenantSwitch = useSwitchTenant();

  const [allowedKeys, setAllowedKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [openKeys, setOpenKeys] = useState<string[]>([]);
  const [scrollMask, setScrollMask] = useState<ScrollMaskState>("none");

  const submenuTriggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const navScrollRef = useRef<HTMLElement | null>(null);

  const openCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const liveBadges = useNavLiveBadges({ allowedKeys });

  useEffect(() => {
    let active = true;

    void Promise.allSettled(
      ALL_NAV_ITEMS.map(async (item) => {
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
      if (!active) return;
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
          [...prev].every((key) => nextAllowed.has(key))
        ) {
          return prev;
        }
        return nextAllowed;
      });
    });

    return () => {
      active = false;
    };
  }, [can, currentUser.data]);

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

  const activeMatch = useMemo(() => {
    let best: ActiveMatch | undefined;
    for (const entry of visibleEntries) {
      const items = isZoneGroup(entry) ? entry.items : [entry];
      for (const item of items) {
        const matchingRoute = [item.route, item.activeRoute]
          .filter((route): route is string => route !== undefined)
          .filter(
            (route) =>
              pathname === route || pathname.startsWith(`${route}/`),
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
  }, [updateScrollMask, visibleSections.length, siderCollapsed]);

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

  const handleSelectRoute = useCallback(
    (route: string) => {
      setOpenKeys([]);
      closeMobileSider();
      navigate(route);
    },
    [closeMobileSider, navigate],
  );

  const handleToggleCollapse = useCallback(() => {
    setOpenKeys([]);
    setSiderCollapsed(!siderCollapsed);
  }, [setSiderCollapsed, siderCollapsed]);

  const handleOpenChange = useCallback(
    (nextKeys: string[]) => {
      if (
        nextKeys.length > openKeys.length &&
        document.activeElement instanceof HTMLElement
      ) {
        submenuTriggerRef.current = document.activeElement;
      } else if (
        nextKeys.length < openKeys.length &&
        submenuTriggerRef.current
      ) {
        window.setTimeout(() => submenuTriggerRef.current?.focus(), 0);
      }
      setOpenKeys(nextKeys);
    },
    [openKeys.length],
  );

  const showRailTooltips = !isMobile && siderCollapsed;

  const menuItems: MenuItems = useMemo(() => {
    const buildEntry = (entry: NavZone) => {
      const isActive = activeEntryKey === entry.key;
      const title = t(entry.labelKey);
      const badge = liveBadges[entry.key];

      if (!isZoneGroup(entry)) {
        const iconNode = (
          <span
            className="app-sider__icon-wrapper"
            aria-label={title}
            {...(isActive ? { "aria-current": "page" } : {})}
          >
            {entry.icon}
            {badge && badge.count !== undefined && badge.count > 0 ? (
              <span
                className={`app-sider__live-badge app-sider__live-badge--${badge.status || "warning"}`}
                data-testid={`live-badge-${entry.key}`}
              >
                {formatBadgeCount(badge.count)}
              </span>
            ) : null}
          </span>
        );

        return {
          key: entry.key,
          title: "",
          icon: showRailTooltips ? (
            <Tooltip
              placement="right"
              mouseEnterDelay={TOOLTIP_ENTER_DELAY}
              title={badge?.tooltip ? `${title} (${badge.tooltip})` : title}
            >
              {iconNode}
            </Tooltip>
          ) : (
            iconNode
          ),
          label: title,
          onClick: () => handleSelectRoute(entry.route),
        };
      }

      const isSubmenuOpen = openKeys.includes(entry.key);
      const groupBadgeCount = entry.items.reduce(
        (acc, cur) => acc + (liveBadges[cur.key]?.count ?? 0),
        0,
      );

      const groupIconNode = (
        <span
          className="app-sider__icon-wrapper"
          aria-label={title}
          {...(isActive ? { "aria-current": "page" } : {})}
        >
          {entry.icon}
          {groupBadgeCount > 0 ? (
            <span
              className="app-sider__live-badge app-sider__live-badge--warning"
              data-testid={`live-badge-${entry.key}`}
            >
              {formatBadgeCount(groupBadgeCount)}
            </span>
          ) : null}
        </span>
      );

      return {
        key: entry.key,
        popupClassName: "app-sider-popup",
        icon: showRailTooltips ? (
          <Tooltip
            placement="right"
            mouseEnterDelay={TOOLTIP_ENTER_DELAY}
            title={title}
            open={isSubmenuOpen ? false : undefined}
          >
            {groupIconNode}
          </Tooltip>
        ) : (
          groupIconNode
        ),
        label: title,
        children: buildZoneChildren(entry, t, handleSelectRoute, liveBadges),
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
    showRailTooltips,
    t,
    handleSelectRoute,
  ]);

  const accountMenuItems: MenuProps["items"] = useMemo(
    () => [
      {
        key: "settings",
        icon: <SettingsNavIcon size={18} />,
        label: <span>{t("settings.title")}</span>,
        onClick: () => handleSelectRoute(routes.settings),
      },
      {
        key: "change-tenant",
        icon: <SwitchTenantNavIcon size={18} />,
        label: <span>{t("common.changeTenant")}</span>,
        disabled: tenantSwitch.isLoading,
        onClick: () => void tenantSwitch.switchTenant(),
      },
      { type: "divider" },
      {
        key: "logout",
        icon: <LogoutNavIcon size={18} />,
        danger: true,
        label: <span>{t("common.logout")}</span>,
        disabled: isLoggingOut,
        onClick: () => void logoutUser(),
      },
    ],
    [handleSelectRoute, isLoggingOut, logoutUser, t, tenantSwitch],
  );

  const displayName =
    currentUser.data?.name?.trim() ||
    currentUser.data?.email?.split("@")[0] ||
    "";
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const collapseLabel = siderCollapsed
    ? t("navigation.expandSider", "Mở rộng thanh điều hướng")
    : t("navigation.collapseSider", "Thu gọn thanh điều hướng");

  const navClassName = [
    "app-sider__navigation",
    scrollMask !== "none" ? `app-sider__navigation--mask-${scrollMask}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const renderContent = (mobile = false) => {
    const isCollapsedView = !mobile && siderCollapsed;
    const contentVariantClass = mobile
      ? "app-sider__content--mobile"
      : isCollapsedView
        ? "app-sider__content--compact"
        : "app-sider__content--expanded";

    const searchButton = (
      <Button
        type="text"
        className="app-sider__search-btn"
        aria-label={t("navigation.commandPalette.title", "Tìm kiếm nhanh")}
        onClick={openCommandPalette}
      >
        <SearchNavIcon size={18} />
        {!isCollapsedView ? (
          <>
            <span className="app-sider__search-label">
              {t("navigation.commandPalette.title", "Tìm kiếm nhanh")}
            </span>
            <kbd className="app-sider__search-kbd">Ctrl K</kbd>
          </>
        ) : null}
      </Button>
    );

    return (
      <div
        ref={mobile ? undefined : contentRef}
        className={`app-sider__content ${contentVariantClass}`}
      >
        {/* 1. Giữ nguyên icon/logo ứng dụng gốc của AppTitle */}
        <div className="app-sider__logo">
          <div className="app-sider__brand">
            {TitleComponent ? (
              <TitleComponent collapsed={isCollapsedView} />
            ) : (
              <AppTitle collapsed={isCollapsedView} />
            )}
          </div>
        </div>

        {/* 2. Nút tìm kiếm nhanh (Ctrl + K) */}
        <div className="app-sider__search-action">
          {isCollapsedView ? (
            <Tooltip
              placement="right"
              mouseEnterDelay={TOOLTIP_ENTER_DELAY}
              title={t(
                "navigation.commandPalette.tooltip",
                "Tìm kiếm nhanh (Ctrl + K)",
              )}
            >
              {searchButton}
            </Tooltip>
          ) : (
            searchButton
          )}
        </div>

        {/* 3. Cột điều hướng nghiệp vụ (cuộn độc lập, đẩy footer sát đáy) */}
        <nav
          ref={mobile ? undefined : navScrollRef}
          className={
            mobile
              ? "app-sider__navigation app-sider__navigation--mobile"
              : navClassName
          }
          aria-label={t("navigation.drawerTitle")}
          onScroll={mobile ? undefined : updateScrollMask}
        >
          <Menu
            className="app-sider__menu"
            inlineCollapsed={isCollapsedView}
            items={menuItems}
            mode="inline"
            openKeys={openKeys}
            onOpenChange={handleOpenChange}
            selectedKeys={activeMatch ? [activeMatch.item.key] : []}
            theme="light"
            triggerSubMenuAction="click"
          />
        </nav>

        {/* 4. Cụm tiện ích & tài khoản ghim ở đáy */}
        <div className="app-sider__footer">
          <Dropdown
            overlayClassName="app-sider-account-dropdown"
            placement="topLeft"
            trigger={["click"]}
            menu={{ items: accountMenuItems }}
          >
            <Button
              className="app-sider__account"
              type="text"
              aria-label={t("navigation.accountMenu")}
            >
              <Avatar size={32} src={currentUser.data?.avatar}>
                {avatarInitial}
              </Avatar>
              {!isCollapsedView && displayName ? (
                <span className="app-sider__account-meta">
                  <strong className="app-sider__account-name">
                    {displayName}
                  </strong>
                  {currentUser.data?.email ? (
                    <span className="app-sider__account-email">
                      {currentUser.data.email}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </Button>
          </Dropdown>

          {!mobile ? (
            <Tooltip
              placement="right"
              mouseEnterDelay={TOOLTIP_ENTER_DELAY}
              title={collapseLabel}
              open={isCollapsedView ? undefined : false}
            >
              <Button
                aria-expanded={!siderCollapsed}
                aria-label={collapseLabel}
                className="app-sider__collapse-toggle"
                onClick={handleToggleCollapse}
                type="text"
              >
                {siderCollapsed ? (
                  <PanelLeftOpen aria-hidden="true" size={18} />
                ) : (
                  <PanelLeftClose aria-hidden="true" size={18} />
                )}
              </Button>
            </Tooltip>
          ) : null}
        </div>
      </div>
    );
  };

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
        {renderContent(false)}
      </Layout.Sider>

      {isMobile ? (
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
      ) : null}

      <CommandPalette
        open={isCommandPaletteOpen}
        onClose={closeCommandPalette}
        allowedKeys={allowedKeys}
        liveBadges={liveBadges}
      />
    </>
  );
};
