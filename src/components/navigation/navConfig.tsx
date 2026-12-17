/**
 * SPLIT-03: navigation rail configuration (zones, items, required permissions).
 * The AppSider component renders it; CommandPalette searches it.
 */
import type { ReactNode } from "react";

import { PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED } from "@/api/payroll/payroll.api";
import type { AccessResource } from "@/types/roles/roles.types";
import { routes } from "@/constants/routes";
import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import {
  CustomersNavIcon,
  DocumentsNavIcon,
  DriverAttendanceNavIcon,
  DriverExpiringNavIcon,
  DriversNavIcon,
  FinanceZoneIcon,
  InvoicesNavIcon,
  LoadsNavIcon,
  MoreNavIcon,
  OperationsDashboardIcon,
  OperationsMonitorIcon,
  PaymentsNavIcon,
  PayPoliciesNavIcon,
  PayrollNavIcon,
  PayrollReconciliationNavIcon,
  PayrollZoneIcon,
  ProfitabilityNavIcon,
  SettlementsNavIcon,
  TerminalsNavIcon,
  TmsApprovalsNavIcon,
  TmsDispatchNavIcon,
  TripsNavIcon,
  TrucksNavIcon,
} from "@/components/navIcons";

export type NavPermission = { resource: AccessResource; action: string };

export type NavZoneItem = {
  icon: ReactNode;
  key: string;
  labelKey: string;
  route: string;
  /** Route pattern used to keep legacy resource pages associated with this item. */
  activeRoute?: string;
  /** Resource của Refine — kiểm tra quyền "list". */
  resource?: string;
  /** Quyền chi tiết — được ưu tiên hơn `resource`. */
  permission?: NavPermission;
  /** Một số route lồng nhau cần cả quyền của cha và quyền riêng của màn hình. */
  permissions?: readonly NavPermission[];
  /** Nhóm con trong menu nổi của khu vực (tiêu đề `navigation.sections.*`). */
  sectionKey?: string;
};

/** Khu vực có menu nổi chứa các màn hình con. */
export type NavZoneGroup = {
  key: string;
  labelKey: string;
  icon: ReactNode;
  items: readonly NavZoneItem[];
};

/** Mỗi phần tử của NAV_ZONES là một khu vực (có `items`) hoặc một mục lẻ (có `route`). */
export type NavZone = NavZoneGroup | NavZoneItem;

const TMS_RAIL_ITEMS: readonly NavZoneItem[] = [
  {
    icon: <OperationsDashboardIcon />,
    key: "app:tms-dashboard",
    labelKey: "navigation.items.tms-flow",
    route: routes.tmsFlow.root,
    permission: { resource: "loads", action: "list" },
  },
  {
    icon: <TmsDispatchNavIcon />,
    key: "app:tms-dispatch",
    labelKey: "navigation.items.tms-dispatch",
    route: routes.tmsFlow.dispatch,
    permission: { resource: "loads", action: "list" },
  },
  {
    icon: <TmsApprovalsNavIcon />,
    key: "app:tms-approvals",
    labelKey: "navigation.items.tms-approvals",
    route: routes.tmsFlow.approvals,
    permission: { resource: "ai-dispatch", action: "AI_DISPATCH_VIEW" },
    permissions: [{ resource: "loads", action: "list" }],
  },
  {
    icon: <OperationsMonitorIcon />,
    key: "app:tms-live-tracking",
    labelKey: "navigation.items.tms-live-tracking",
    route: routes.tmsFlow.liveTracking,
    permission: { resource: "loads", action: "list" },
  },
];

const OPERATIONS_RAIL_ITEMS: readonly NavZoneItem[] = [
  {
    icon: <LoadsNavIcon />,
    key: "res:loads",
    labelKey: "navigation.items.loads",
    route: routes.resources.loads.list,
    resource: "loads",
    sectionKey: "dispatch",
  },
  {
    icon: <TripsNavIcon />,
    key: "res:trips",
    labelKey: "navigation.items.trips",
    route: routes.resources.trips.list,
    resource: "trips",
    sectionKey: "dispatch",
  },
  {
    icon: <TrucksNavIcon />,
    key: "res:trucks",
    labelKey: "navigation.items.trucks",
    route: routes.resources.trucks.list,
    resource: "trucks",
    sectionKey: "vehicles",
  },
];

const FINANCE_RAIL_ZONE: NavZoneGroup = {
  key: "zone:finance",
  labelKey: "navigation.zones.finance",
  icon: <FinanceZoneIcon />,
  items: [
    {
      icon: <InvoicesNavIcon size={18} />,
      key: "res:invoices",
      labelKey: "navigation.items.invoices",
      route: routes.resources.invoices.list,
      resource: "invoices",
      sectionKey: "cashflow",
    },
    {
      icon: <PaymentsNavIcon size={18} />,
      key: "res:payments",
      labelKey: "navigation.items.payments",
      route: routes.resources.payments.list,
      resource: "payments",
      sectionKey: "cashflow",
    },
    {
      icon: <ProfitabilityNavIcon size={18} />,
      key: "app:profitability",
      labelKey: "navigation.items.profitability",
      route: routes.profitability,
      permission: { resource: "profitability", action: "PROFITABILITY_VIEW" },
      sectionKey: "reports",
    },
  ],
};

const PAYROLL_RAIL_ZONE: NavZoneGroup = {
  key: "zone:payroll",
  labelKey: "navigation.zones.payroll",
  icon: <PayrollZoneIcon />,
  items: [
    {
      icon: <SettlementsNavIcon size={18} />,
      key: "app:settlements",
      labelKey: "navigation.items.settlements",
      route: routes.resources.settlements.list,
      permission: { resource: "settlements", action: "SETTLEMENT_VIEW" },
      sectionKey: "settlement",
    },
    {
      icon: <PayPoliciesNavIcon size={18} />,
      key: "app:pay-policies",
      labelKey: "navigation.items.pay-policies",
      route: routes.resources.settlements.policies,
      permission: { resource: "driver-pay-policies", action: "POLICY_VIEW" },
      sectionKey: "settlement",
    },
    {
      icon: <PayrollNavIcon size={18} />,
      key: "app:payroll",
      labelKey: "navigation.items.payroll",
      route: routes.payroll,
      permission: { resource: "payroll", action: "PAYROLL_VIEW" },
      sectionKey: "payroll-run",
    },
    ...(PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED
      ? ([
          {
            icon: <PayrollReconciliationNavIcon size={18} />,
            key: "app:payroll-reconciliation",
            labelKey: "navigation.items.payroll-reconciliation",
            route: routes.payrollReconciliation,
            permission: { resource: "payroll", action: "PAYROLL_VIEW" },
            sectionKey: "payroll-run",
          },
        ] satisfies readonly NavZoneItem[])
      : []),
    // D-02: luồng tài xế tự đăng nhập đang ẩn chờ chốt spec (không xóa code).
  ],
};

/**
 * Everything that is not a daily TMS/operations destination. Kept as one
 * flyout so the rail stays short without a "+N" bucket; permissions still
 * filter the individual children.
 */
const OTHER_RAIL_ZONE: NavZoneGroup = {
  key: "zone:other",
  labelKey: "navigation.railSections.other",
  icon: <MoreNavIcon />,
  items: [
    {
      icon: <CustomersNavIcon size={18} />,
      key: "res:customers",
      labelKey: "navigation.items.customers",
      route: routes.resources.customers.list,
      resource: "customers",
    },
    {
      icon: <DriversNavIcon size={18} />,
      key: "res:drivers",
      labelKey: "navigation.items.drivers",
      route: routes.resources.drivers.list,
      resource: "drivers",
    },
    {
      icon: <DriverAttendanceNavIcon size={18} />,
      key: "app:driver-attendance",
      labelKey: "navigation.items.driver-attendance",
      route: driverProfileRoutes.attendance,
      permission: { resource: "drivers", action: "ATTENDANCE_VIEW" },
    },
    {
      icon: <TerminalsNavIcon size={18} />,
      key: "res:terminals",
      labelKey: "navigation.items.terminals",
      route: routes.resources.terminals.list,
      resource: "terminals",
      sectionKey: "cargo",
    },
    {
      icon: <DriverExpiringNavIcon size={18} />,
      key: "app:driver-expiring",
      labelKey: "navigation.items.driver-expiring",
      route: driverProfileRoutes.expiring,
      permission: { resource: "drivers", action: "list" },
    },
    {
      icon: <DocumentsNavIcon size={18} />,
      key: "res:documents",
      labelKey: "navigation.items.documents",
      route: routes.resources.documents.list,
      resource: "documents",
    },
  ],
};

export type NavRailSection = {
  key: string;
  labelKey: string;
  entries: readonly NavZone[];
};

/** Rail zones grouped by business area; each section renders its own header. */
export const NAV_RAIL_SECTIONS: readonly NavRailSection[] = [
  {
    key: "tms",
    labelKey: "navigation.railSections.tms",
    entries: TMS_RAIL_ITEMS,
  },
  {
    key: "operations",
    labelKey: "navigation.railSections.operations",
    entries: OPERATIONS_RAIL_ITEMS,
  },
  {
    key: "finance",
    labelKey: "navigation.railSections.finance",
    entries: [FINANCE_RAIL_ZONE],
  },
  {
    key: "payroll",
    labelKey: "navigation.railSections.payroll",
    entries: [PAYROLL_RAIL_ZONE],
  },
  {
    key: "other",
    labelKey: "navigation.railSections.other",
    entries: [OTHER_RAIL_ZONE],
  },
];

/**
 * Flat view kept for the command palette and existing consumers. Order follows
 * the rail sections.
 */
export const NAV_ZONES: readonly NavZone[] = NAV_RAIL_SECTIONS.flatMap(
  (section) => section.entries,
);

/** Phân biệt khu vực có menu con với mục lẻ (bấm là sang trang luôn). */
export const isZoneGroup = (entry: NavZone): entry is NavZoneGroup =>
  "items" in entry;

