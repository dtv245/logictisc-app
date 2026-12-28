import { MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import { Badge, Button, Drawer, Layout, Menu, type MenuProps } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { isNavGroup, type NavItem } from "@/config/navigation";
import {
  ALL_NAV_ITEMS,
  filterVisibleEntries,
  findActiveNavItem,
} from "@/components/layout/navVisibility";
import { env } from "@/config/env";
import type { NavBadgesMap } from "@/hooks/layout/useNavLiveBadges";
import "./AppSider.scss";

interface AppSiderProps {
  allowedKeys: ReadonlySet<string>;
  /** Mở app thì menu chỉ còn biểu tượng; người dùng vẫn bấm mở rộng được. */
  startsCollapsed?: boolean;
  liveBadges: NavBadgesMap;
  /** Màn hẹp dưới 992: menu nằm trong ngăn mở từ nút ở đầu trang. */
  narrow: boolean;
  onClose: () => void;
  open: boolean;
}

/** Menu trái dựng từ `navConfig`, chỉ gồm mục người dùng được xem. */
export const AppSider = ({
  allowedKeys,
  liveBadges,
  narrow,
  onClose,
  open,
  startsCollapsed = false,
}: AppSiderProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(startsCollapsed);

  const entries = useMemo(() => filterVisibleEntries(allowedKeys), [allowedKeys]);
  const active = findActiveNavItem(entries, pathname);

  const [openKeys, setOpenKeys] = useState<string[]>(["zone:operations"]);
  const [shownGroup, setShownGroup] = useState<string>();
  // Sang trang thuộc nhóm khác thì mở nhóm đó, để mục đang chọn luôn nhìn thấy.
  if (active?.groupKey !== shownGroup) {
    setShownGroup(active?.groupKey);
    if (active?.groupKey && !openKeys.includes(active.groupKey)) {
      setOpenKeys([...openKeys, active.groupKey]);
    }
  }

  const renderLabel = (key: string, labelKey: string, count: number) => (
    <span className="app-sider__label">
      <span>{t(labelKey)}</span>
      {count > 0 ? (
        <Badge count={count} data-testid={`live-badge-${key}`} size="small" />
      ) : null}
    </span>
  );
  const countOf = (item: NavItem) => liveBadges[item.key]?.count ?? 0;
  const titleOf = (item: NavItem) => {
    const badge = liveBadges[item.key];
    return badge ? t(badge.tooltipKey, { count: badge.count }) : t(item.labelKey);
  };
  const toMenuItem = (item: NavItem) => ({
    key: item.key,
    icon: item.icon,
    label: renderLabel(item.key, item.labelKey, countOf(item)),
    title: titleOf(item),
    ...(item.key === active?.itemKey ? { "aria-current": "page" as const } : {}),
  });
  const items: MenuProps["items"] = entries.map((entry) => {
    if (!isNavGroup(entry)) return toMenuItem(entry);
    // Nhóm đang đóng thì hiện tổng số của các mục bên trong.
    const isOpen = !collapsed && openKeys.includes(entry.key);
    const total = entry.items.reduce((sum, item) => sum + countOf(item), 0);
    return {
      key: entry.key,
      icon: entry.icon,
      label: renderLabel(entry.key, entry.labelKey, isOpen ? 0 : total),
      children: entry.items.map(toMenuItem),
    };
  });

  const menu = (
    <nav aria-label={t("navigation.drawerTitle")} className="app-sider__navigation">
      <Menu
        className="app-sider__menu"
        items={items}
        mode="inline"
        onClick={({ key }) => {
          const target = ALL_NAV_ITEMS.find((item) => item.key === key);
          onClose();
          if (target) navigate(target.route);
        }}
        selectedKeys={active ? [active.itemKey] : []}
        // Menu thu gọn tự mở nhóm bằng khung nổi.
        {...(collapsed && !narrow ? {} : { openKeys, onOpenChange: setOpenKeys })}
      />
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
        width={260}
      >
        {menu}
      </Drawer>
    );
  }

  return (
    <Layout.Sider
      className="app-sider"
      collapsed={collapsed}
      collapsedWidth={56}
      theme="light"
      trigger={null}
      width={220}
    >
      {menu}
      <Button
        aria-expanded={!collapsed}
        aria-label={t(collapsed ? "navigation.expandSider" : "navigation.collapseSider")}
        className="app-sider__toggle"
        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        onClick={() => setCollapsed(!collapsed)}
        type="text"
      />
    </Layout.Sider>
  );
};
