/** Lọc menu theo quyền và tìm mục đang mở theo đường dẫn hiện tại. */
import {
  isNavGroup,
  NAV_ENTRIES,
  SEARCH_ONLY_ITEMS,
  type NavEntry,
  type NavItem,
} from "@/config/navigation";

/** Mọi trang mở được từ khung app, gồm cả trang không có mục riêng trong menu. */
export const ALL_NAV_ITEMS: readonly NavItem[] = [
  ...NAV_ENTRIES.flatMap((entry) => (isNavGroup(entry) ? entry.items : [entry])),
  ...SEARCH_ONLY_ITEMS,
];

/** Giữ các mục được phép xem; nhóm không còn mục nào thì ẩn. */
export const filterVisibleEntries = (
  allowedKeys: ReadonlySet<string>,
): NavEntry[] =>
  NAV_ENTRIES.flatMap<NavEntry>((entry) => {
    if (!isNavGroup(entry)) return allowedKeys.has(entry.key) ? [entry] : [];
    const items = entry.items.filter((item) => allowedKeys.has(item.key));
    return items.length > 0 ? [{ ...entry, items }] : [];
  });

/** Mục có route khớp dài nhất với đường dẫn; `groupKey` là nhóm chứa mục đó. */
export const findActiveNavItem = (
  entries: readonly NavEntry[],
  pathname: string,
): { itemKey: string; groupKey?: string } | undefined => {
  let best: { itemKey: string; groupKey?: string; length: number } | undefined;
  for (const entry of entries) {
    const groupKey = isNavGroup(entry) ? entry.key : undefined;
    for (const { alsoAt = [], key, route } of isNavGroup(entry) ? entry.items : [entry]) {
      for (const path of [route, ...alsoAt]) {
        const matches = pathname === path || pathname.startsWith(`${path}/`);
        if (matches && path.length > (best?.length ?? 0)) {
          best = { itemKey: key, groupKey, length: path.length };
        }
      }
    }
  }
  return best && { itemKey: best.itemKey, groupKey: best.groupKey };
};
