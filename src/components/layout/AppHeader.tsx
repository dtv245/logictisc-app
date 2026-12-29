import { Badge, Button } from "antd";
import { Menu, Search } from "lucide-react";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";

import "./AppHeader.scss";

interface AppHeaderProps {
  /** Chỗ để `PageHeader` đặt nút của trang. */
  actionsRef: Ref<HTMLDivElement>;
  /** Chỗ để `PageHeader` đặt tên trang và tab. */
  headingRef: Ref<HTMLDivElement>;
  /** Trong Lark chỉ còn phần của trang, không có nút menu và ô tìm. */
  insideLark: boolean;
  menuOpen: boolean;
  /** Màn hẹp dưới 992: menu mở bằng nút, ô tìm nằm trong menu. */
  narrow: boolean;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
  /** Số tin chưa đọc, ghi trên nút menu vì chuông nằm trong menu. */
  unread: number | string;
}

/** Thanh đầu trang: tên trang và tab bên trái, ô tìm và nút của trang bên phải. */
export const AppHeader = ({
  actionsRef,
  headingRef,
  insideLark,
  menuOpen,
  narrow,
  onOpenMenu,
  onOpenSearch,
  unread,
}: AppHeaderProps) => {
  const { t } = useTranslation();
  const Bar = insideLark ? "div" : "header";
  const searchLabel = t("navigation.commandPalette.title");

  return (
    <Bar className={narrow ? "app-header app-header--narrow" : "app-header"}>
      {narrow && !insideLark ? (
        <Badge count={unread} offset={[-6, 6]} size="small" title={t("notifications.center.unreadCount", { unread })}>
          <Button
            aria-controls="app-menu-drawer"
            aria-expanded={menuOpen}
            aria-label={t("navigation.drawerTitle")}
            icon={<Menu />}
            onClick={onOpenMenu}
            type="text"
          />
        </Badge>
      ) : null}
      <div className="app-header__heading" ref={headingRef} />
      {narrow || insideLark ? null : (
        <button
          aria-keyshortcuts="Control+K"
          aria-label={searchLabel}
          className="app-search"
          onClick={onOpenSearch}
          type="button"
        >
          <Search aria-hidden />
          <span className="app-search__label">{searchLabel}</span>
          <kbd>Ctrl K</kbd>
        </button>
      )}
      <div className="app-header__actions" ref={actionsRef} />
    </Bar>
  );
};
