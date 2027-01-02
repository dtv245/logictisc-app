/** Khung chung của app: menu trái chạy hết chiều cao, bên phải là thanh đầu trang và vùng nội dung. */

import { Layout } from "antd";
import { useEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { AppHeader } from "@/components/layout/AppHeader";
import { AppSider } from "@/components/layout/AppSider";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { LarkTabBar } from "@/components/layout/LarkTabBar";
import { useAllowedNavKeys } from "@/components/layout/useAllowedNavKeys";
import { useNotificationFeed } from "@/components/layout/useNotificationFeed";
import { PageBarContext } from "@/components/ui/PageBarContext";
import { routes } from "@/constants/routes";
import { useLarkShell } from "@/hooks/lark/useLarkShell";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useNarrowScreen } from "@/hooks/ui/useNarrowScreen";
import { useNavLiveBadges } from "@/hooks/layout/useNavLiveBadges";
import { readBackgroundLocation } from "@/utils/router/backgroundLocation";
import "./AppLayout.scss";

const { dispatch, liveTracking } = routes.tmsFlow;
/** Sang trang khác thì dựng lại nội dung; các tab của Điều phối tính là một trang. */
const pageKeyOf = (pathname: string) => (pathname === liveTracking ? dispatch : pathname);

export const AppLayout = () => {
  const location = useLocation();
  // Ngăn tạo/sửa mở trên trang nền thì khóa lấy theo trang nền để danh sách phía sau không tải lại.
  const background = readBackgroundLocation(location);
  const pageKey = pageKeyOf(background?.pathname ?? location.pathname);
  const narrow = useNarrowScreen();
  // Lark đã có tên app, thông báo và tài khoản của nó; điện thoại chuyển mục bằng thanh dưới.
  const insideLark = useLarkShell();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [heading, setHeading] = useState<HTMLElement | null>(null);
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const [titleId, setTitleId] = useState<string>();
  const pageBar = useMemo(() => ({ actions, heading, narrow, setTitleId }), [actions, heading, narrow]);
  const { data: currentUser } = useCurrentUser();
  const allowedKeys = useAllowedNavKeys(currentUser);
  const liveBadges = useNavLiveBadges({ allowedKeys });
  const feed = useNotificationFeed({ enabled: !insideLark });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((isOpen) => !isOpen);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const openSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
  };

  return (
    <Layout className="app-shell" hasSider={!narrow}>
      <AppSider
        allowedKeys={allowedKeys}
        feed={feed}
        insideLark={insideLark}
        liveBadges={liveBadges}
        narrow={narrow}
        onClose={() => setMenuOpen(false)}
        onOpenSearch={openSearch}
        open={menuOpen}
      />
      <Layout className="app-shell__body">
        <AppHeader
          actionsRef={setActions}
          headingRef={setHeading}
          insideLark={insideLark}
          menuOpen={menuOpen}
          narrow={narrow}
          onOpenMenu={() => setMenuOpen(true)}
          onOpenSearch={openSearch}
          unread={feed.isError ? 0 : feed.unreadLabel}
        />
        <Layout.Content aria-labelledby={titleId} id="main-content" role="main">
          <div className="app-content">
            <div className="app-route-transition" key={pageKey}>
              <PageBarContext.Provider value={pageBar}>
                <Outlet />
              </PageBarContext.Provider>
            </div>
          </div>
        </Layout.Content>
        {insideLark && narrow ? <LarkTabBar allowedKeys={allowedKeys} onOpenMenu={() => setMenuOpen(true)} /> : null}
      </Layout>
      <CommandPalette
        allowedKeys={allowedKeys}
        liveBadges={liveBadges}
        onClose={() => setSearchOpen(false)}
        open={searchOpen}
      />
    </Layout>
  );
};
