import { Avatar, Button, Dropdown, Tooltip, type MenuProps } from "antd";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";

import { TOOLTIP_ENTER_DELAY } from "@/components/layout/siderMenu";
import type { CurrentUser } from "@/types/auth.types";

interface SiderFooterProps {
  accountMenuItems: MenuProps["items"];
  collapsed: boolean;
  currentUser: CurrentUser | undefined;
  /** Bỏ trống trên mobile: ngăn kéo không có nút thu gọn. */
  onToggleCollapse?: () => void;
}

/** Tài khoản và nút thu gọn, ghim ở đáy thanh điều hướng. */
export const SiderFooter = ({
  accountMenuItems,
  collapsed,
  currentUser,
  onToggleCollapse,
}: SiderFooterProps) => {
  const { t } = useTranslation();
  const displayName =
    currentUser?.name?.trim() || currentUser?.email?.split("@")[0] || "";
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const collapseLabel = collapsed
    ? t("navigation.expandSider", "Mở rộng thanh điều hướng")
    : t("navigation.collapseSider", "Thu gọn thanh điều hướng");

  return (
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
          <Avatar size={32} src={currentUser?.avatar}>
            {avatarInitial}
          </Avatar>
          {!collapsed && displayName ? (
            <span className="app-sider__account-meta">
              <strong className="app-sider__account-name">{displayName}</strong>
              {currentUser?.email ? (
                <span className="app-sider__account-email">
                  {currentUser.email}
                </span>
              ) : null}
            </span>
          ) : null}
        </Button>
      </Dropdown>

      {onToggleCollapse ? (
        <Tooltip
          placement="right"
          mouseEnterDelay={TOOLTIP_ENTER_DELAY}
          title={collapseLabel}
          open={collapsed ? undefined : false}
        >
          <Button
            aria-expanded={!collapsed}
            aria-label={collapseLabel}
            className="app-sider__collapse-toggle"
            onClick={onToggleCollapse}
            type="text"
          >
            {collapsed ? (
              <PanelLeftOpen aria-hidden="true" size={18} />
            ) : (
              <PanelLeftClose aria-hidden="true" size={18} />
            )}
          </Button>
        </Tooltip>
      ) : null}
    </div>
  );
};
