import type { MenuProps } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import {
  LogoutNavIcon,
  SettingsNavIcon,
  SwitchTenantNavIcon,
} from "@/components/layout/navIcons";
import { routes } from "@/constants/routes";
import { useLogoutUser } from "@/hooks/useLogoutUser";
import { useSwitchTenant } from "@/hooks/useSwitchTenant";

/** Menu tài khoản: cài đặt, đổi doanh nghiệp, đăng xuất. */
export const useAccountMenuItems = (
  onSelectRoute: (route: string) => void,
): MenuProps["items"] => {
  const { t } = useTranslation();
  const { logoutUser, isLoading: isLoggingOut } = useLogoutUser();
  const tenantSwitch = useSwitchTenant();

  return useMemo(
    () => [
      {
        key: "settings",
        icon: <SettingsNavIcon size={18} />,
        label: <span>{t("settings.title")}</span>,
        onClick: () => onSelectRoute(routes.settings),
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
    [onSelectRoute, isLoggingOut, logoutUser, t, tenantSwitch],
  );
};
