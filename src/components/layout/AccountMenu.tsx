import { LogoutOutlined, SettingOutlined, SwapOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Dropdown } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { routes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useLogoutUser } from "@/hooks/auth/useLogoutUser";
import { useSwitchTenant } from "@/hooks/auth/useSwitchTenant";

/** Tài khoản ở góc phải đầu trang: cài đặt, đổi công ty, đăng xuất. */
export const AccountMenu = ({ showName }: { showName: boolean }) => {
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
            icon: <SettingOutlined aria-hidden />,
            label: t("settings.title"),
            onClick: () => navigate(routes.settings),
          },
          {
            key: "change-tenant",
            icon: <SwapOutlined aria-hidden />,
            label: t("common.changeTenant"),
            disabled: isSwitching,
            onClick: () => void switchTenant(),
          },
          { type: "divider" },
          {
            key: "logout",
            icon: <LogoutOutlined aria-hidden />,
            danger: true,
            label: t("common.logout"),
            disabled: isLoggingOut,
            onClick: () => void logoutUser(),
          },
        ],
      }}
      placement="bottomRight"
      trigger={["click"]}
    >
      <Button
        aria-label={t("navigation.accountMenu")}
        className="app-header__account"
        type="text"
      >
        <Avatar icon={displayName ? undefined : <UserOutlined />} size={24} src={currentUser?.avatar}>
          {displayName.charAt(0).toUpperCase()}
        </Avatar>
        {showName && displayName ? (
          <span className="app-header__account-name">{displayName}</span>
        ) : null}
      </Button>
    </Dropdown>
  );
};
