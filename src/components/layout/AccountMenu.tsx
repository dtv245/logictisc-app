import { Avatar, Button, Dropdown, Tooltip } from "antd";
import { ArrowLeftRight, LogOut, Settings, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { routes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useLogoutUser } from "@/hooks/auth/useLogoutUser";
import { useSwitchTenant } from "@/hooks/auth/useSwitchTenant";

interface AccountMenuProps {
  /** Gọi khi người dùng sang trang khác, để đóng menu trên màn hẹp. */
  onNavigate?: () => void;
  showName: boolean;
}

/** Tài khoản ở đáy menu trái: cài đặt, đổi công ty, đăng xuất. */
export const AccountMenu = ({ onNavigate, showName }: AccountMenuProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const { logoutUser, isLoading: isLoggingOut } = useLogoutUser();
  const { isLoading: isSwitching, switchTenant } = useSwitchTenant();
  const displayName =
    currentUser?.name?.trim() || currentUser?.email?.split("@")[0] || "";

  return (
    <Dropdown
      menu={{
        items: [
          {
            key: "settings",
            icon: <Settings aria-hidden />,
            label: t("settings.title"),
            onClick: () => {
              onNavigate?.();
              navigate(routes.settings);
            },
          },
          {
            key: "change-tenant",
            icon: <ArrowLeftRight aria-hidden />,
            label: t("common.changeTenant"),
            disabled: isSwitching,
            onClick: () => void switchTenant(),
          },
          { type: "divider" },
          {
            key: "logout",
            icon: <LogOut aria-hidden />,
            danger: true,
            label: t("common.logout"),
            disabled: isLoggingOut,
            onClick: () => void logoutUser(),
          },
        ],
      }}
      placement="topLeft"
      trigger={["click"]}
    >
      <Tooltip placement="right" title={showName ? undefined : (displayName || t("navigation.accountMenu"))}>
        <Button
          aria-label={t("navigation.accountMenu")}
          className="app-sider__action app-sider__account"
          type="text"
        >
          <Avatar icon={displayName ? undefined : <User />} size={32} src={currentUser?.avatar}>
            {displayName.charAt(0).toUpperCase()}
          </Avatar>
          {showName && displayName ? (
            <span className="app-sider__account-name">{displayName}</span>
          ) : null}
        </Button>
      </Tooltip>
    </Dropdown>
  );
};
