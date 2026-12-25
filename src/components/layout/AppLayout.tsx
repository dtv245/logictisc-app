/** Khung chung của app: đầu trang chạy hết chiều ngang, menu trái và vùng nội dung bên dưới. */

import { Grid, Layout } from "antd";
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { AppHeader } from "@/components/layout/AppHeader";
import { AppSider } from "@/components/layout/AppSider";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { useAllowedNavKeys } from "@/components/layout/useAllowedNavKeys";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useNavLiveBadges } from "@/hooks/useNavLiveBadges";
import "./AppLayout.scss";

export const AppLayout = () => {
  const { pathname } = useLocation();
  const narrow = Grid.useBreakpoint().lg === false && window.innerWidth < 992;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: currentUser } = useCurrentUser();
  const allowedKeys = useAllowedNavKeys(currentUser);
  const liveBadges = useNavLiveBadges({ allowedKeys });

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

  return (
    <Layout className="app-shell">
      <AppHeader
        menuOpen={menuOpen}
        narrow={narrow}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <Layout className="app-shell__body" hasSider={!narrow}>
        <AppSider
          allowedKeys={allowedKeys}
          liveBadges={liveBadges}
          narrow={narrow}
          onClose={() => setMenuOpen(false)}
          open={menuOpen}
        />
        <Layout.Content id="main-content" role="main">
          <div className="app-content">
            <div className="app-route-transition" key={pathname}>
              <Outlet />
            </div>
          </div>
        </Layout.Content>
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
