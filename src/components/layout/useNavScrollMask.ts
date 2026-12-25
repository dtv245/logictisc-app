import { useCallback, useEffect, useState, type RefObject } from "react";

type ScrollMaskState = "none" | "top" | "bottom" | "both";

const getScrollMask = (element: HTMLElement): ScrollMaskState => {
  const canScrollUp = element.scrollTop > 2;
  const canScrollDown =
    element.scrollHeight - element.clientHeight - element.scrollTop > 2;
  if (canScrollUp && canScrollDown) return "both";
  if (canScrollUp) return "top";
  return canScrollDown ? "bottom" : "none";
};

interface UseNavScrollMaskOptions {
  navRef: RefObject<HTMLElement>;
  contentRef: RefObject<HTMLElement>;
  collapsed: boolean;
  sectionCount: number;
  entryCount: number;
  activeEntryKey: string | undefined;
  pathname: string;
}

/** Làm mờ mép menu khi còn nội dung bị che, và cuộn tới mục đang mở. */
export const useNavScrollMask = ({
  navRef,
  contentRef,
  collapsed,
  sectionCount,
  entryCount,
  activeEntryKey,
  pathname,
}: UseNavScrollMaskOptions) => {
  const [scrollMask, setScrollMask] = useState<ScrollMaskState>("none");

  const updateScrollMask = useCallback(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const nextMask = getScrollMask(navEl);
    setScrollMask((prev) => (prev === nextMask ? prev : nextMask));
  }, [navRef]);

  useEffect(() => {
    updateScrollMask();
    const navEl = navRef.current;
    const contentEl = contentRef.current;
    if (!navEl) return;

    window.addEventListener("resize", updateScrollMask);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updateScrollMask())
        : null;
    resizeObserver?.observe(navEl);
    if (contentEl) {
      resizeObserver?.observe(contentEl);
    }

    return () => {
      window.removeEventListener("resize", updateScrollMask);
      resizeObserver?.disconnect();
    };
  }, [navRef, contentRef, updateScrollMask, sectionCount, collapsed]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || !activeEntryKey) return;
    const activeNode = navEl.querySelector<HTMLElement>(
      '[aria-current="page"], .ant-menu-item-selected, .ant-menu-submenu-selected > .ant-menu-submenu-title',
    );
    const targetItem =
      activeNode?.closest<HTMLElement>(".ant-menu-item, .ant-menu-submenu-title") ??
      activeNode;
    if (targetItem && typeof targetItem.scrollIntoView === "function") {
      targetItem.scrollIntoView({ block: "nearest" });
    }
    updateScrollMask();
  }, [navRef, pathname, activeEntryKey, entryCount, updateScrollMask]);

  return { scrollMask, updateScrollMask };
};
