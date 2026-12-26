import { MenuOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Layout } from "antd";
import { useTranslation } from "react-i18next";

import { AccountMenu } from "@/components/layout/AccountMenu";
import { AppTitle } from "@/components/layout/AppTitle";
import { NotificationHeaderIcon } from "@/components/layout/NotificationHeaderIcon";
import "./AppHeader.scss";

interface AppHeaderProps {
  menuOpen: boolean;
  /** Màn hẹp dưới 992: menu mở bằng nút, ô tìm nhanh thu thành nút. */
  narrow: boolean;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
}

/** Đầu trang chung: logo, tìm nhanh, chuông thông báo, tài khoản. */
export const AppHeader = ({
  menuOpen,
  narrow,
  onOpenMenu,
  onOpenSearch,
}: AppHeaderProps) => {
  const { t } = useTranslation();
  const searchLabel = t("navigation.commandPalette.title");

  return (
    <Layout.Header className="app-header">
      <div className="app-header__side">
        {narrow ? (
          <Button
            aria-controls="app-menu-drawer"
            aria-expanded={menuOpen}
            aria-label={t("navigation.drawerTitle")}
            icon={<MenuOutlined />}
            onClick={onOpenMenu}
            type="text"
          />
        ) : null}
        <AppTitle />
      </div>
      <div className="app-header__side">
        {narrow ? (
          <Button
            aria-label={searchLabel}
            icon={<SearchOutlined aria-hidden />}
            onClick={onOpenSearch}
            type="text"
          />
        ) : (
          <button
            aria-keyshortcuts="Control+K"
            aria-label={searchLabel}
            className="app-header__search"
            onClick={onOpenSearch}
            type="button"
          >
            <SearchOutlined aria-hidden />
            <span className="app-header__search-label">{searchLabel}</span>
            <kbd>Ctrl K</kbd>
          </button>
        )}
        <NotificationHeaderIcon placement="bottomRight" />
        <AccountMenu showName={!narrow} />
      </div>
    </Layout.Header>
  );
};
