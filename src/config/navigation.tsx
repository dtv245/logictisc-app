/**
 * Menu trái: thứ tự nhóm, mục và quyền cần có để thấy mục đó.
 * `AppSider` vẽ menu, `CommandPalette` tìm trong cùng danh sách này, trang danh sách lấy đường dẫn.
 */
import {
  Banknote, ChartColumn, FolderOpen, IdCard, LayoutDashboard, Milestone, Package, Route, Settings, Truck, Users, Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import { PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED } from "@/api/payroll/payroll.api";
import type { ScreenFlag } from "@/config/featureFlags";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { routes } from "@/constants/routes";
import type { AccessResource } from "@/types/roles/roles.types";

export type NavPermission = { resource: AccessResource; action: string };

export type NavItem = {
  key: string;
  labelKey: string;
  route: string;
  /** Trang khác cũng thuộc mục này, mở trang đó thì mục này sáng lên. */
  alsoAt?: readonly string[];
  /** Tên trang, khi trong menu phải gọi khác để khỏi trùng tên nhóm. */
  titleKey?: string;
  /** Chỉ mục nằm ngoài nhóm mới có biểu tượng. */
  icon?: ReactNode;
  /** Resource của Refine — kiểm tra quyền "list". */
  resource?: string;
  /** Quyền chi tiết — được ưu tiên hơn `resource`. */
  permission?: NavPermission;
  /** Màn còn đợi API: chỉ có trong menu khi cờ bật. */
  flag?: ScreenFlag;
};

export type NavGroup = {
  key: string;
  labelKey: string;
  icon: ReactNode;
  /** Nằm dưới đáy menu, cạnh thông báo và tài khoản. */
  atBottom?: boolean;
  items: readonly NavItem[];
};

export type NavEntry = NavGroup | NavItem;

/** Phân biệt nhóm có mục con với mục lẻ (bấm là sang trang luôn). */
export const isNavGroup = (entry: NavEntry): entry is NavGroup =>
  "items" in entry;

const LOADS_LIST: NavPermission = { resource: "loads", action: "list" };

export const NAV_ENTRIES: readonly NavEntry[] = [
  {
    key: "app:tms-dashboard",
    icon: <LayoutDashboard aria-hidden />,
    labelKey: "navigation.items.tms-flow",
    route: routes.tmsFlow.root,
    permission: LOADS_LIST,
  },
  {
    key: "app:tms-dispatch",
    icon: <Route aria-hidden />,
    labelKey: "navigation.items.tms-dispatch",
    route: routes.tmsFlow.dispatch,
    alsoAt: [routes.tmsFlow.liveTracking],
    permission: LOADS_LIST,
  },
  {
    key: "res:loads",
    icon: <Package aria-hidden />,
    labelKey: "navigation.items.loads",
    route: routes.resources.loads.list,
    resource: "loads",
  },
  {
    key: "res:trips",
    icon: <Milestone aria-hidden />,
    labelKey: "navigation.items.trips",
    route: routes.resources.trips.list,
    resource: "trips",
  },
  {
    key: "zone:fleet",
    icon: <Truck aria-hidden />,
    labelKey: "navigation.zones.fleet",
    items: [
      { key: "res:trucks", labelKey: "navigation.items.trucks", route: routes.resources.trucks.list, resource: "trucks" },
      { key: "res:terminals", labelKey: "navigation.items.terminals", route: routes.resources.terminals.list, resource: "terminals" },
    ],
  },
  {
    key: "zone:drivers",
    icon: <IdCard aria-hidden />,
    labelKey: "navigation.items.drivers",
    items: [
      {
        key: "res:drivers",
        labelKey: "navigation.items.driver-list",
        titleKey: "navigation.items.drivers",
        route: routes.resources.drivers.list,
        resource: "drivers",
      },
      {
        key: "app:driver-attendance",
        labelKey: "navigation.items.driver-attendance",
        route: driverProfileRoutes.attendance,
        permission: { resource: "drivers", action: "ATTENDANCE_VIEW" },
      },
      {
        key: "app:driver-expiring",
        labelKey: "navigation.items.driver-expiring",
        route: driverProfileRoutes.expiring,
        permission: { resource: "drivers", action: "list" },
      },
    ],
  },
  {
    key: "res:customers",
    icon: <Users aria-hidden />,
    labelKey: "navigation.items.customers",
    route: routes.resources.customers.list,
    resource: "customers",
  },
  {
    key: "zone:finance",
    icon: <Banknote aria-hidden />,
    labelKey: "navigation.zones.finance",
    items: [
      { key: "res:invoices", labelKey: "navigation.items.invoices", route: routes.resources.invoices.list, resource: "invoices" },
      { key: "res:payments", labelKey: "navigation.items.payments", route: routes.resources.payments.list, resource: "payments" },
      {
        key: "app:profitability",
        labelKey: "navigation.items.profitability",
        route: routes.profitability,
        permission: { resource: "profitability", action: "PROFITABILITY_VIEW" },
      },
    ],
  },
  {
    key: "app:reports",
    icon: <ChartColumn aria-hidden />,
    labelKey: "navigation.items.reports",
    route: routes.reports,
    permission: { resource: "reports", action: "FINANCIAL_VIEW" },
  },
  {
    key: "zone:payroll",
    icon: <Wallet aria-hidden />,
    labelKey: "navigation.zones.payroll",
    items: [
      {
        key: "app:settlements",
        labelKey: "navigation.items.settlements",
        route: routes.resources.settlements.list,
        permission: { resource: "settlements", action: "SETTLEMENT_VIEW" },
      },
      {
        key: "app:payroll",
        labelKey: "navigation.items.payroll",
        route: routes.payroll,
        permission: { resource: "payroll", action: "PAYROLL_VIEW" },
      },
      // D-02: luồng tài xế tự đăng nhập đang ẩn chờ chốt spec (không xóa code).
    ],
  },
  {
    key: "res:documents",
    icon: <FolderOpen aria-hidden />,
    labelKey: "navigation.items.documents",
    route: routes.resources.documents.list,
    resource: "documents",
  },
  {
    key: "zone:settings",
    icon: <Settings aria-hidden />,
    labelKey: "settings.title",
    atBottom: true,
    items: [
      { key: "app:settings", labelKey: "settings.general", route: routes.settings },
      {
        key: "app:lark-settings",
        labelKey: "larkSettings.title",
        route: routes.larkSettings,
        permission: { resource: "settings", action: "LARK_SETTINGS_VIEW" },
        flag: "larkSettings",
      },
      {
        key: "app:ai-settings",
        labelKey: "settings.ai",
        route: routes.aiSettings,
        permission: { resource: "settings", action: "AI_SETTINGS_VIEW" },
      },
    ],
  },
];

/**
 * Trang không có mục riêng trong menu: mở từ tab của Điều phối, từ nút trong Quyết toán và Bảng lương,
 * hoặc gõ tên ở ô tìm nhanh.
 */
export const SEARCH_ONLY_ITEMS: readonly NavItem[] = [
  { key: "app:live-map", labelKey: "navigation.items.live-map", route: routes.tmsFlow.liveTracking, permission: LOADS_LIST },
  {
    key: "app:pay-policies",
    labelKey: "navigation.items.pay-policies",
    route: routes.resources.settlements.policies,
    permission: { resource: "driver-pay-policies", action: "POLICY_VIEW" },
  },
  ...(PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED
    ? [
        {
          key: "app:payroll-reconciliation",
          labelKey: "navigation.items.payroll-reconciliation",
          route: routes.payrollReconciliation,
          permission: { resource: "payroll", action: "PAYROLL_VIEW" },
        } satisfies NavItem,
      ]
    : []),
];

const findTrail = (matches: (item: NavItem) => boolean): readonly string[] | undefined => {
  for (const entry of NAV_ENTRIES) {
    const items = isNavGroup(entry) ? entry.items : [entry];
    const item = items.find(matches);
    if (item) {
      return isNavGroup(entry) && !item.titleKey ? [entry.labelKey, item.labelKey] : [item.titleKey ?? item.labelKey];
    }
  }
  return undefined;
};

/**
 * Khoá tên của nhóm (nếu có) và của trang chứa resource; `undefined` khi resource không có trong menu.
 * Mục mượn quyền của resource khác (Tổng quan mượn quyền xem đơn) chỉ xét sau cùng.
 */
export const findNavTrail = (resource: string): readonly string[] | undefined =>
  findTrail((item) => item.resource === resource)
  ?? findTrail((item) => !item.resource && item.permission?.resource === resource);
