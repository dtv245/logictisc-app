import { AppstoreOutlined, CarOutlined, ClockCircleOutlined, FileTextOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

import { ALL_NAV_ITEMS, findActiveNavItem } from "@/components/layout/navVisibility";
import { NAV_ENTRIES } from "@/config/navigation";

import "./LarkTabBar.scss";

/** Ba mục hay dùng nhất khi không ngồi máy tính; các mục còn lại nằm trong "Thêm". */
const TABS: readonly { icon: ReactNode; labelKey?: string; navKey: string }[] = [
  { icon: <ClockCircleOutlined aria-hidden />, labelKey: "larkShell.tasks", navKey: "app:tms-dashboard" },
  { icon: <FileTextOutlined aria-hidden />, navKey: "res:loads" },
  { icon: <CarOutlined aria-hidden />, navKey: "res:trips" },
];

interface LarkTabBarProps {
  allowedKeys: ReadonlySet<string>;
  onOpenMenu: () => void;
}

/** Thanh chuyển mục ở đáy màn khi mở app trong Lark trên điện thoại. */
export const LarkTabBar = ({ allowedKeys, onOpenMenu }: LarkTabBarProps) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const activeKey = findActiveNavItem(NAV_ENTRIES, pathname)?.itemKey;

  return (
    <nav aria-label={t("larkShell.label")} className="lark-tab-bar">
      {TABS.map(({ icon, labelKey, navKey }) => {
        const item = ALL_NAV_ITEMS.find(({ key }) => key === navKey);
        if (!item || !allowedKeys.has(navKey)) return null;
        return (
          <Link
            aria-current={activeKey === navKey ? "page" : undefined}
            className="lark-tab-bar__tab"
            key={navKey}
            to={item.route}
          >
            {icon}
            {t(labelKey ?? item.labelKey)}
          </Link>
        );
      })}
      <button className="lark-tab-bar__tab" onClick={onOpenMenu} type="button">
        <AppstoreOutlined aria-hidden />
        {t("larkShell.more")}
      </button>
    </nav>
  );
};
