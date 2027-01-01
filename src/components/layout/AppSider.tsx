import { Badge, Button, Drawer, Layout, Menu, Tooltip, type MenuProps } from "antd";
import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { AccountMenu } from "@/components/layout/AccountMenu";
import { AppTitle } from "@/components/layout/AppTitle";
import { NotificationHeaderIcon } from "@/components/layout/NotificationHeaderIcon";
import { ALL_NAV_ITEMS, filterVisibleEntries, findActiveNavItem } from "@/components/layout/navVisibility";
import { useSiderCollapsed } from "@/components/layout/useSiderCollapsed";
import type { NotificationFeed } from "@/components/layout/useNotificationFeed";
import { env } from "@/config/env";
import { isNavGroup, type NavEntry, type NavItem } from "@/config/navigation";
import type { NavBadgesMap } from "@/hooks/layout/useNavLiveBadges";
import "./AppSider.scss";

interface AppSiderProps {
  allowedKeys: ReadonlySet<string>;
  feed: NotificationFeed;
  /** Trong Lark không có logo, chuông, tài khoản và ô tìm: Lark đã có phần của nó. */
  insideLark?: boolean;
  liveBadges: NavBadgesMap;
  /** Màn hẹp dưới 992: menu nằm trong ngăn mở từ nút ở đầu trang. */
  narrow: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  open: boolean;
}

interface NavIconProps {
  children: ReactNode;
  /** antd gắn lớp của nó vào biểu tượng. */
  className?: string;
  count: number;
  navKey: string;
  /** Tên hiện khi rê chuột; mục lẻ đã có tên do antd hiện. */
  tooltip?: string;
  /** Bảng con đang mở cạnh biểu tượng thì không hiện tên đè lên. */
  tooltipHidden?: boolean;
}

/** Biểu tượng của menu thu gọn: số việc nằm ở góc, tên hiện khi rê chuột. */
const NavIcon = ({ children, className = "", count, navKey, tooltip, tooltipHidden }: NavIconProps) => {
  const icon = (
    <span className={`app-sider__icon ${className}`}>
      {children}
      {count > 0 ? (
        <span aria-hidden className="app-sider__count">
          <Badge count={count} data-testid={`live-badge-${navKey}`} size="small" />
        </span>
      ) : null}
    </span>
  );
  return tooltip ? <Tooltip open={tooltipHidden ? false : undefined} placement="right" title={tooltip}>{icon}</Tooltip> : icon;
};

/** Menu trái dựng từ `navConfig`, chỉ gồm mục người dùng được xem. */
export const AppSider = ({
  allowedKeys,
  feed,
  insideLark = false,
  liveBadges,
  narrow,
  onClose,
  onOpenSearch,
  open,
}: AppSiderProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [siderCollapsed, setCollapsed] = useSiderCollapsed();
  const collapsed = siderCollapsed && !narrow;

  const entries = useMemo(() => filterVisibleEntries(allowedKeys), [allowedKeys]);
  const active = findActiveNavItem(entries, pathname);

  const [openKeys, setOpenKeys] = useState<string[]>([]);
  // Bảng con đang nổi cạnh menu thu gọn; mỗi lúc một bảng.
  const [flyoutKeys, setFlyoutKeys] = useState<string[]>([]);
  const [shownGroup, setShownGroup] = useState<string>();
  const navRef = useRef<HTMLElement>(null);
  // Sang trang thuộc nhóm khác thì mở nhóm đó, để mục đang chọn luôn nhìn thấy.
  if (active?.groupKey !== shownGroup) {
    setShownGroup(active?.groupKey);
    if (active?.groupKey && !openKeys.includes(active.groupKey)) {
      setOpenKeys([...openKeys, active.groupKey]);
    }
  }

  // Menu thu gọn dùng bảng con nổi: nhấn Escape đóng bảng con và trả tiêu điểm về biểu tượng nhóm.
  useEffect(() => {
    if (!collapsed || flyoutKeys.length === 0) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const triggerKey = flyoutKeys.at(-1);
      setFlyoutKeys([]);
      if (triggerKey) {
        const focusTrigger = () =>
          navRef.current
            ?.querySelector<HTMLElement>(`.ant-menu-submenu-title[data-menu-id$="${triggerKey}"]`)
            ?.focus();
        focusTrigger();
        // Sau Enter, thư viện đợi 6 khung hình mới đưa tiêu điểm vào bảng con; Escape nhấn sớm hơn thì phải giành lại.
        let framesLeft = 10;
        const keepFocus = () => {
          const focused = document.activeElement;
          if (!focused || focused === document.body || focused.closest(".ant-menu-submenu-popup")) focusTrigger();
          framesLeft -= 1;
          if (framesLeft > 0) requestAnimationFrame(keepFocus);
        };
        requestAnimationFrame(keepFocus);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [collapsed, flyoutKeys]);

  /** `iconOnly`: chữ chỉ dành cho trình đọc màn hình, con số đã nằm trên biểu tượng. */
  const renderLabel = (key: string, labelKey: string, count: number, iconOnly: boolean) => (
    <span className="app-sider__label">
      <span>{t(labelKey)}</span>
      {count > 0 && iconOnly ? `, ${count}` : null}
      {count > 0 && !iconOnly ? (
        <Badge count={count} data-testid={`live-badge-${key}`} size="small" />
      ) : null}
    </span>
  );
  const countOf = (item: NavItem) => liveBadges[item.key]?.count ?? 0;
  /** Tên mục, kèm ý nghĩa của con số nếu có. */
  const titleOf = (item: NavItem) => {
    const badge = liveBadges[item.key];
    return badge ? `${t(item.labelKey)}, ${t(badge.tooltipKey, { count: badge.count })}` : t(item.labelKey);
  };
  const toMenuItem = (item: NavItem) => ({
    key: item.key,
    icon: item.icon ? (
      <NavIcon count={collapsed ? countOf(item) : 0} navKey={item.key}>{item.icon}</NavIcon>
    ) : undefined,
    label: renderLabel(item.key, item.labelKey, countOf(item), collapsed && Boolean(item.icon)),
    title: titleOf(item),
    ...(countOf(item) > 0 ? { "aria-label": titleOf(item) } : {}),
    ...(item.key === active?.itemKey ? { "aria-current": "page" as const } : {}),
  });
  const toMenuItems = (shown: readonly NavEntry[]): MenuProps["items"] => shown.map((entry) => {
    if (!isNavGroup(entry)) return toMenuItem(entry);
    // Nhóm đang đóng thì hiện tổng số của các mục bên trong.
    const isOpen = !collapsed && openKeys.includes(entry.key);
    const total = entry.items.reduce((sum, item) => sum + countOf(item), 0);
    return {
      key: entry.key,
      icon: (
        <NavIcon
          count={collapsed ? total : 0}
          navKey={entry.key}
          tooltip={collapsed ? t(entry.labelKey) : undefined}
          tooltipHidden={flyoutKeys.includes(entry.key)}
        >
          {entry.icon}
        </NavIcon>
      ),
      label: renderLabel(entry.key, entry.labelKey, isOpen ? 0 : total, collapsed),
      popupClassName: "app-sider-flyout",
      children: entry.items.map(toMenuItem),
    };
  });

  const atBottom = (entry: NavEntry) => isNavGroup(entry) && entry.atBottom === true;
  const renderMenu = (shown: readonly NavEntry[]) => (
    <Menu
      className="app-sider__menu"
      items={toMenuItems(shown)}
      mode="inline"
      onClick={({ key }) => {
        const target = ALL_NAV_ITEMS.find((item) => item.key === key);
        onClose();
        if (target) navigate(target.route);
      }}
      onOpenChange={collapsed ? setFlyoutKeys : setOpenKeys}
      openKeys={collapsed ? flyoutKeys : openKeys}
      selectedKeys={active ? [active.itemKey] : []}
      triggerSubMenuAction="click"
    />
  );

  const menu = (
    <nav aria-label={t("navigation.drawerTitle")} className="app-sider__navigation" ref={navRef}>
      <div className="app-sider__main">{renderMenu(entries.filter((entry) => !atBottom(entry)))}</div>
      <div className="app-sider__footer">
        {narrow ? null : (
          <Tooltip placement="right" title={collapsed ? t("navigation.expandSider") : undefined}>
            <Button
              aria-expanded={!collapsed}
              aria-label={t(collapsed ? "navigation.expandSider" : "navigation.collapseSider")}
              className="app-sider__action"
              icon={collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              onClick={() => {
                setFlyoutKeys([]);
                setCollapsed(!collapsed);
              }}
              type="text"
            />
          </Tooltip>
        )}
        {insideLark ? null : <NotificationHeaderIcon feed={feed} onNavigate={onClose} showLabel={!collapsed} />}
        {renderMenu(entries.filter(atBottom))}
        {insideLark ? null : <AccountMenu onNavigate={onClose} showName={!collapsed} />}
      </div>
    </nav>
  );

  if (narrow) {
    return (
      <Drawer
        id="app-menu-drawer"
        onClose={onClose}
        open={open}
        placement="left"
        rootClassName="app-sider-drawer"
        styles={{ body: { padding: 0 } }}
        title={env.appName}
        width={280}
      >
        {insideLark ? null : (
          <Button block className="app-sider__search" icon={<Search aria-hidden />} onClick={onOpenSearch}>
            {t("navigation.commandPalette.title")}
          </Button>
        )}
        {menu}
      </Drawer>
    );
  }

  return (
    <Layout.Sider
      className="app-sider"
      collapsed={collapsed}
      collapsedWidth={64}
      theme="light"
      trigger={null}
      width={220}
    >
      {insideLark ? null : <AppTitle showName={!collapsed} />}
      {menu}
    </Layout.Sider>
  );
};
