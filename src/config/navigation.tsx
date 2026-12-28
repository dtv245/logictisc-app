/**
 * Menu trái: thứ tự nhóm, mục và quyền cần có để thấy mục đó.
 * `AppSider` vẽ menu, `CommandPalette` tìm trong cùng danh sách này, trang danh sách lấy đường dẫn.
 */
import {
  CarOutlined,
  DashboardOutlined,
  DeploymentUnitOutlined,
  DollarOutlined,
  FolderOpenOutlined,
  SettingOutlined,
  TeamOutlined,
  WalletOutlined,
} from "@ant-design/icons";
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
    icon: <DashboardOutlined aria-hidden />,
    labelKey: "navigation.items.tms-flow",
    route: routes.tmsFlow.root,
    permission: LOADS_LIST,
  },
  {
    key: "zone:operations",
    icon: <DeploymentUnitOutlined aria-hidden />,
    labelKey: "navigation.zones.operations",
    items: [
      { key: "res:loads", labelKey: "navigation.items.loads", route: routes.resources.loads.list, resource: "loads" },
      { key: "app:tms-dispatch", labelKey: "navigation.items.tms-dispatch", route: routes.tmsFlow.dispatch, permission: LOADS_LIST },
      { key: "res:trips", labelKey: "navigation.items.trips", route: routes.resources.trips.list, resource: "trips" },
      { key: "app:live-map", labelKey: "navigation.items.live-map", route: routes.tmsFlow.liveTracking, permission: LOADS_LIST },
    ],
  },
  {
    key: "zone:fleet",
    icon: <CarOutlined aria-hidden />,
    labelKey: "navigation.zones.fleet",
    items: [
      { key: "res:trucks", labelKey: "navigation.items.trucks", route: routes.resources.trucks.list, resource: "trucks" },
      { key: "res:drivers", labelKey: "navigation.items.drivers", route: routes.resources.drivers.list, resource: "drivers" },
      { key: "res:terminals", labelKey: "navigation.items.terminals", route: routes.resources.terminals.list, resource: "terminals" },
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
    icon: <TeamOutlined aria-hidden />,
    labelKey: "navigation.items.customers",
    route: routes.resources.customers.list,
    resource: "customers",
  },
  {
    key: "zone:finance",
    icon: <DollarOutlined aria-hidden />,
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
    key: "zone:payroll",
    icon: <WalletOutlined aria-hidden />,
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
    icon: <FolderOpenOutlined aria-hidden />,
    labelKey: "navigation.items.documents",
    route: routes.resources.documents.list,
    resource: "documents",
  },
  {
    key: "zone:settings",
    icon: <SettingOutlined aria-hidden />,
    labelKey: "settings.title",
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
 * Trang con không có mục riêng trong menu: mở từ nút trong trang Quyết toán và Bảng lương,
 * hoặc gõ tên ở ô tìm nhanh.
 */
export const SEARCH_ONLY_ITEMS: readonly NavItem[] = [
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
      return isNavGroup(entry) ? [entry.labelKey, item.labelKey] : [item.labelKey];
    }
  }
  return undefined;
};

/**
 * Khoá tên của nhóm (nếu có) và của mục chứa resource; `undefined` khi resource không có trong menu.
 * Mục mượn quyền của resource khác (Tổng quan mượn quyền xem đơn) chỉ xét sau cùng.
 */
export const findNavTrail = (resource: string): readonly string[] | undefined =>
  findTrail((item) => item.resource === resource)
  ?? findTrail((item) => !item.resource && item.permission?.resource === resource);
