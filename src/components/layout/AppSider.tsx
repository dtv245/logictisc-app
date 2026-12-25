import {
  useThemedLayoutContext,
  type RefineThemedLayoutV2SiderProps,
} from "@refinedev/antd";
import { Drawer, Grid, Layout, Menu } from "antd";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import { AppTitle } from "@/components/layout/AppTitle";
import { CommandPalette } from "@/components/layout/CommandPalette";
import {
  filterVisibleSections,
  findActiveNavMatch,
} from "@/components/layout/navVisibility";
import { SiderFooter } from "@/components/layout/SiderFooter";
import { SiderSearchButton } from "@/components/layout/SiderSearchButton";
import { buildSiderMenuItems } from "@/components/layout/siderMenu";
import { useAccountMenuItems } from "@/components/layout/useAccountMenuItems";
import { useAllowedNavKeys } from "@/components/layout/useAllowedNavKeys";
import { useNavScrollMask } from "@/components/layout/useNavScrollMask";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useNavLiveBadges } from "@/hooks/useNavLiveBadges";
import "./AppSider.scss";

export const AppSider: FC<RefineThemedLayoutV2SiderProps> = ({
  Title: TitleComponent = AppTitle,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const screens = Grid.useBreakpoint();
  const isMobile =
    screens.md === false &&
    typeof window !== "undefined" &&
    window.innerWidth < 768;

  const {
    mobileSiderOpen,
    setMobileSiderOpen,
    siderCollapsed,
    setSiderCollapsed,
  } = useThemedLayoutContext();

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  const submenuTriggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const navScrollRef = useRef<HTMLElement>(null);

  const closeMobileSider = useCallback(
    () => setMobileSiderOpen(false),
    [setMobileSiderOpen],
  );
  const openCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const closeCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);

  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const { data: currentUser } = useCurrentUser();
  const allowedKeys = useAllowedNavKeys(currentUser);
  const liveBadges = useNavLiveBadges({ allowedKeys });

  const visibleSections = useMemo(
    () => filterVisibleSections(allowedKeys),
    [allowedKeys],
  );
  const visibleEntries = useMemo(
    () => visibleSections.flatMap((section) => section.entries),
    [visibleSections],
  );
  const activeMatch = useMemo(
    () => findActiveNavMatch(visibleEntries, pathname),
    [visibleEntries, pathname],
  );
  const activeEntryKey = activeMatch?.entryKey;

  const { scrollMask, updateScrollMask } = useNavScrollMask({
    navRef: navScrollRef,
    contentRef,
    collapsed: siderCollapsed,
    sectionCount: visibleSections.length,
    entryCount: visibleEntries.length,
    activeEntryKey,
    pathname,
  });

  const handleSelectRoute = useCallback(
    (route: string) => {
      setOpenKeys([]);
      closeMobileSider();
      navigate(route);
    },
    [closeMobileSider, navigate],
  );
  const accountMenuItems = useAccountMenuItems(handleSelectRoute);

  const handleToggleCollapse = useCallback(() => {
    setOpenKeys([]);
    setSiderCollapsed(!siderCollapsed);
  }, [setSiderCollapsed, siderCollapsed]);

  // Đóng menu con thì trả focus về mục đã mở nó.
  const handleOpenChange = useCallback(
    (nextKeys: string[]) => {
      if (
        nextKeys.length > openKeys.length &&
        document.activeElement instanceof HTMLElement
      ) {
        submenuTriggerRef.current = document.activeElement;
      } else if (
        nextKeys.length < openKeys.length &&
        submenuTriggerRef.current
      ) {
        window.setTimeout(() => submenuTriggerRef.current?.focus(), 0);
      }
      setOpenKeys(nextKeys);
    },
    [openKeys.length],
  );

  const showTooltips = !isMobile && siderCollapsed;
  const menuItems = useMemo(
    () =>
      buildSiderMenuItems({
        sections: visibleSections,
        activeEntryKey,
        openKeys,
        liveBadges,
        showTooltips,
        t,
        onSelectRoute: handleSelectRoute,
      }),
    [
      visibleSections,
      activeEntryKey,
      openKeys,
      liveBadges,
      showTooltips,
      t,
      handleSelectRoute,
    ],
  );

  const renderContent = (mobile: boolean) => {
    const isCollapsedView = !mobile && siderCollapsed;
    const contentVariant = mobile
      ? "mobile"
      : isCollapsedView
        ? "compact"
        : "expanded";
    const navModifier = mobile
      ? " app-sider__navigation--mobile"
      : scrollMask !== "none"
        ? ` app-sider__navigation--mask-${scrollMask}`
        : "";

    return (
      <div
        ref={mobile ? undefined : contentRef}
        className={`app-sider__content app-sider__content--${contentVariant}`}
      >
        <div className="app-sider__logo">
          <div className="app-sider__brand">
            <TitleComponent collapsed={isCollapsedView} />
          </div>
        </div>

        <SiderSearchButton
          collapsed={isCollapsedView}
          onClick={openCommandPalette}
        />

        {/* Cuộn độc lập, đẩy phần tài khoản sát đáy */}
        <nav
          ref={mobile ? undefined : navScrollRef}
          className={`app-sider__navigation${navModifier}`}
          aria-label={t("navigation.drawerTitle")}
          onScroll={mobile ? undefined : updateScrollMask}
        >
          <Menu
            className="app-sider__menu"
            inlineCollapsed={isCollapsedView}
            items={menuItems}
            mode="inline"
            openKeys={openKeys}
            onOpenChange={handleOpenChange}
            selectedKeys={activeMatch ? [activeMatch.item.key] : []}
            theme="light"
            triggerSubMenuAction="click"
          />
        </nav>

        <SiderFooter
          accountMenuItems={accountMenuItems}
          collapsed={isCollapsedView}
          currentUser={currentUser}
          onToggleCollapse={mobile ? undefined : handleToggleCollapse}
        />
      </div>
    );
  };

  return (
    <>
      <Layout.Sider
        className={`app-sider${!isMobile && !siderCollapsed ? " app-sider--expanded" : ""}`}
        collapsed={isMobile ? true : siderCollapsed}
        collapsedWidth={64}
        theme="light"
        trigger={null}
        width={224}
      >
        {renderContent(false)}
      </Layout.Sider>

      {isMobile ? (
        <Drawer
          className="app-sider-mobile-drawer"
          id="app-sider-mobile-drawer"
          open={mobileSiderOpen}
          onClose={closeMobileSider}
          placement="left"
          width={280}
          closable={false}
          maskClosable
          keyboard
          styles={{ body: { padding: 0, height: "100%" } }}
        >
          {renderContent(true)}
        </Drawer>
      ) : null}

      <CommandPalette
        open={isCommandPaletteOpen}
        onClose={closeCommandPalette}
        allowedKeys={allowedKeys}
        liveBadges={liveBadges}
      />
    </>
  );
};
