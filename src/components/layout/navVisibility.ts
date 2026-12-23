/** Lọc menu theo quyền và tìm mục đang mở theo đường dẫn hiện tại. */
import {
  isZoneGroup,
  NAV_RAIL_SECTIONS,
  NAV_ZONES,
  type NavRailSection,
  type NavZone,
  type NavZoneItem,
} from "@/components/layout/navConfig";

export type VisibleNavSection = Omit<NavRailSection, "entries"> & {
  entries: NavZone[];
};

export type ActiveNavMatch = {
  entryKey: string;
  item: NavZoneItem;
  matchLength: number;
};

export const ALL_NAV_ITEMS: readonly NavZoneItem[] = NAV_ZONES.flatMap(
  (entry) => (isZoneGroup(entry) ? entry.items : [entry]),
);

/** Giữ các mục được phép xem; nhóm hoặc khu vực không còn mục nào thì ẩn. */
export const filterVisibleSections = (
  allowedKeys: ReadonlySet<string>,
): VisibleNavSection[] =>
  NAV_RAIL_SECTIONS.map((section) => ({
    ...section,
    entries: section.entries.flatMap<NavZone>((entry) => {
      if (isZoneGroup(entry)) {
        const items = entry.items.filter((item) => allowedKeys.has(item.key));
        return items.length > 0 ? [{ ...entry, items }] : [];
      }
      return allowedKeys.has(entry.key) ? [entry] : [];
    }),
  })).filter((section) => section.entries.length > 0);

/** Mục có route khớp dài nhất với đường dẫn; bằng nhau thì lấy mục đứng trước. */
export const findActiveNavMatch = (
  entries: readonly NavZone[],
  pathname: string,
): ActiveNavMatch | undefined => {
  let best: ActiveNavMatch | undefined;
  for (const entry of entries) {
    const items = isZoneGroup(entry) ? entry.items : [entry];
    for (const item of items) {
      const matchingRoute = [item.route, item.activeRoute]
        .filter((route): route is string => route !== undefined)
        .filter(
          (route) => pathname === route || pathname.startsWith(`${route}/`),
        )
        .sort((left, right) => right.length - left.length)[0];
      if (matchingRoute && (!best || matchingRoute.length > best.matchLength)) {
        best = { entryKey: entry.key, item, matchLength: matchingRoute.length };
      }
    }
  }
  return best;
};
