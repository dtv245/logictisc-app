/** Dựng các mục của Menu bên trái (icon, số đếm, tooltip, menu con) từ navConfig. */
import { Tooltip, type MenuProps } from "antd";
import type { TFunction } from "i18next";
import type { ReactNode } from "react";

import type {
  NavBadgesMap,
  NavBadgeStatus,
} from "@/hooks/useNavLiveBadges";
import {
  isZoneGroup,
  type NavZone,
  type NavZoneGroup,
  type NavZoneItem,
} from "@/components/layout/navConfig";
import type { VisibleNavSection } from "@/components/layout/navVisibility";

export type MenuItems = NonNullable<MenuProps["items"]>;

export const TOOLTIP_ENTER_DELAY = 0.15;

interface SiderMenuOptions {
  sections: readonly VisibleNavSection[];
  activeEntryKey: string | undefined;
  openKeys: readonly string[];
  liveBadges: NavBadgesMap;
  showTooltips: boolean;
  t: TFunction;
  onSelectRoute: (route: string) => void;
}

const formatBadgeCount = (count: number): string =>
  count > 99 ? "99+" : String(count);

const renderBadge = (
  count: number | undefined,
  status: NavBadgeStatus | undefined,
  { inline = false, testId }: { inline?: boolean; testId?: string } = {},
): ReactNode =>
  count !== undefined && count > 0 ? (
    <span
      className={`app-sider__live-badge ${
        inline ? "app-sider__live-badge--inline " : ""
      }app-sider__live-badge--${status || "warning"}`}
      data-testid={testId}
    >
      {formatBadgeCount(count)}
    </span>
  ) : null;

const buildZoneChildren = (
  zone: NavZoneGroup,
  { t, onSelectRoute, liveBadges }: SiderMenuOptions,
): MenuItems => {
  const toLeaf = (item: NavZoneItem) => {
    const badge = liveBadges[item.key];

    return {
      key: item.key,
      icon: item.icon,
      label: (
        <span className="app-sider-popup__label-row">
          <span>{t(item.labelKey)}</span>
          {renderBadge(badge?.count, badge?.status, { inline: true })}
        </span>
      ),
      onClick: () => onSelectRoute(item.route),
    };
  };

  const sectionCount = new Set(
    zone.items
      .map((item) => item.sectionKey)
      .filter((key): key is string => Boolean(key)),
  ).size;

  if (sectionCount < 2) {
    return zone.items.map(toLeaf);
  }

  const children: MenuItems = [];
  const buckets = new Map<string, MenuItems>();

  for (const item of zone.items) {
    if (!item.sectionKey) {
      children.push(toLeaf(item));
      continue;
    }

    let bucket = buckets.get(item.sectionKey);
    if (!bucket) {
      bucket = [];
      buckets.set(item.sectionKey, bucket);
      if (children.length > 0) {
        children.push({
          type: "divider",
          key: `${zone.key}:divider:${item.sectionKey}`,
        });
      }
      children.push({
        type: "group",
        key: `${zone.key}:section:${item.sectionKey}`,
        label: t(`navigation.sections.${item.sectionKey}`),
        children: bucket,
      });
    }
    bucket.push(toLeaf(item));
  }

  return children;
};

const buildEntry = (entry: NavZone, options: SiderMenuOptions) => {
  const { activeEntryKey, liveBadges, onSelectRoute, openKeys, showTooltips, t } =
    options;
  const title = t(entry.labelKey);

  const renderIcon = (
    badgeNode: ReactNode,
    tooltip: { title: string; open?: boolean },
  ) => {
    const iconNode = (
      <span
        className="app-sider__icon-wrapper"
        aria-label={title}
        {...(activeEntryKey === entry.key ? { "aria-current": "page" } : {})}
      >
        {entry.icon}
        {badgeNode}
      </span>
    );
    return showTooltips ? (
      <Tooltip
        placement="right"
        mouseEnterDelay={TOOLTIP_ENTER_DELAY}
        {...tooltip}
      >
        {iconNode}
      </Tooltip>
    ) : (
      iconNode
    );
  };
  const testId = `live-badge-${entry.key}`;

  if (!isZoneGroup(entry)) {
    const badge = liveBadges[entry.key];
    return {
      key: entry.key,
      title: "",
      icon: renderIcon(renderBadge(badge?.count, badge?.status, { testId }), {
        title: badge?.tooltip ? `${title} (${badge.tooltip})` : title,
      }),
      label: title,
      onClick: () => onSelectRoute(entry.route),
    };
  }

  const groupBadgeCount = entry.items.reduce(
    (total, item) => total + (liveBadges[item.key]?.count ?? 0),
    0,
  );
  return {
    key: entry.key,
    popupClassName: "app-sider-popup",
    icon: renderIcon(renderBadge(groupBadgeCount, "warning", { testId }), {
      title,
      open: openKeys.includes(entry.key) ? false : undefined,
    }),
    label: title,
    children: buildZoneChildren(entry, options),
  };
};

export const buildSiderMenuItems = (options: SiderMenuOptions): MenuItems =>
  options.sections.map((section) => ({
    key: `section:${section.key}`,
    type: "group" as const,
    label: options.t(section.labelKey),
    children: section.entries.map((entry) => buildEntry(entry, options)),
  }));
