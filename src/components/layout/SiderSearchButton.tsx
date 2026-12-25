import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";

import { SearchNavIcon } from "@/components/layout/navIcons";
import { TOOLTIP_ENTER_DELAY } from "@/components/layout/siderMenu";

interface SiderSearchButtonProps {
  collapsed: boolean;
  onClick: () => void;
}

/** Nút mở bảng tìm kiếm nhanh (Ctrl + K). */
export const SiderSearchButton = ({
  collapsed,
  onClick,
}: SiderSearchButtonProps) => {
  const { t } = useTranslation();
  const button = (
    <Button
      type="text"
      className="app-sider__search-btn"
      aria-label={t("navigation.commandPalette.title", "Tìm kiếm nhanh")}
      onClick={onClick}
    >
      <SearchNavIcon size={18} />
      {!collapsed ? (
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
    <div className="app-sider__search-action">
      {collapsed ? (
        <Tooltip
          placement="right"
          mouseEnterDelay={TOOLTIP_ENTER_DELAY}
          title={t(
            "navigation.commandPalette.tooltip",
            "Tìm kiếm nhanh (Ctrl + K)",
          )}
        >
          {button}
        </Tooltip>
      ) : (
        button
      )}
    </div>
  );
};
