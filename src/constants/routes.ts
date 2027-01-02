/**
 * Cung cấp toàn bộ route path của ứng dụng từ một nguồn duy nhất.
 */

const createCrudRoutes = (resource: string) => ({
  // Giữ cùng một convention URL cho mọi resource để router và Refine metadata
  // không tự ghép path theo hai cách khác nhau.
  list: `/${resource}`,
  create: `/${resource}/create`,
  edit: `/${resource}/edit/:id`,
  show: `/${resource}/show/:id`,
});

export const routes = {
  callback: "/auth/callback",
  diagnostics: "/diagnostics",
  /** Trang của tài xế, mở bằng link có mã riêng, không cần đăng nhập. */
  driverTrip: "/t/:token",
  forbidden: "/403",
  /** Tự chuyển tới mục đầu tiên người dùng được xem (`HomeRedirect`). */
  home: "/",
  login: "/login",
  notFound: "/404",
  profile: "/profile",
  settings: "/settings",
  aiSettings: "/settings/ai",
  larkSettings: "/settings/lark",
  profitability: "/finance/profitability",
  fleetMileageAttributions: "/fleet/mileage-attributions",
  reports: "/reports",
  payroll: "/payroll",
  payrollShow: "/payroll/:id",
  payrollReconciliation: "/payroll/reconciliation",
  payslipShow: "/payslips/:id",
  // Real TMS operations flow backed by the loads and AI dispatch APIs.
  tmsFlow: {
    root: "/tms",
    dispatch: "/tms/dispatch",
    /** Tab Chờ duyệt của Điều phối. */
    pending: "/tms/dispatch?view=pending",
    // Legacy: chỉ dùng cho route chuyển hướng
    approvals: "/tms/approvals",
    // Legacy: chỉ dùng cho route chuyển hướng
    liveTracking: "/tms/live-tracking",
    shipment: "/tms/shipments/:shipmentId",
  },
  selectTenant: "/select-tenant",
  resources: {
    accidents: createCrudRoutes("accidents"),
    aiDispatch: createCrudRoutes("ai-dispatch"),
    containers: createCrudRoutes("containers"),
    conversations: createCrudRoutes("conversations"),
    customers: createCrudRoutes("customers"),
    documents: createCrudRoutes("documents"),
    dvir: createCrudRoutes("dvir"),
    drivers: createCrudRoutes("drivers"),
    employees: createCrudRoutes("employees"),
    hosEld: createCrudRoutes("hos-eld"),
    invoices: createCrudRoutes("invoices"),
    loadBoard: createCrudRoutes("load-board"),
    loads: {
      ...createCrudRoutes("loads"),
      /** Phiếu xác nhận vận chuyển (in / lưu PDF), ngoài layout chính. */
      shippingConfirmation: "/loads/:id/shipping-confirmation",
    },
    maintenance: createCrudRoutes("maintenance"),
    notifications: createCrudRoutes("notifications"),
    payments: createCrudRoutes("payments"),
    products: createCrudRoutes("products"),
    settlements: {
      ...createCrudRoutes("settlements"),
      show: "/settlements/:id",
      print: "/settlements/:id/print",
      policies: "/settlements/policies",
      policyShow: "/settlements/policies/:id",
    },
    terminals: createCrudRoutes("terminals"),
    trips: createCrudRoutes("trips"),
    trucks: createCrudRoutes("trucks"),
  },
} as const;

/** Thay `:id` trong một địa chỉ của `routes.resources` bằng mã bản ghi. */
export const recordPath = (pattern: string, id: string): string => pattern.replace(":id", encodeURIComponent(id));

/**
 * Đường dẫn hồ sơ chi tiết Load — màn chi tiết duy nhất của một Load
 * (`/tms/shipments/:id` cũ chỉ còn redirect về đây). `tab` mở thẳng một phần của trang (tài chính, đề xuất AI) hoặc cuộn tới một thẻ.
 */
export const loadShowPath = (loadId: string, tab?: string): string => {
  const path = recordPath(routes.resources.loads.show, loadId);
  return tab ? `${path}?tab=${encodeURIComponent(tab)}` : path;
};

export const settlementPath = (id: string): string => recordPath(routes.resources.settlements.show, id);

export const payrollPath = (id: string): string => recordPath(routes.payrollShow, id);

/** Mở form lập bảng lương, chọn sẵn kỳ. */
export const preparePayrollPath = (payPeriodId: string): string =>
  `${routes.payroll}?payPeriodId=${encodeURIComponent(payPeriodId)}`;

/** Mở form ghi tiền về, chọn sẵn hóa đơn. */
export const recordPaymentPath = (invoiceId: string): string =>
  `${routes.resources.payments.create}?invoiceId=${encodeURIComponent(invoiceId)}`;

/** Đường dẫn phiếu xác nhận vận chuyển của một Load. */
export const loadShippingConfirmationPath = (loadId: string): string =>
  routes.resources.loads.shippingConfirmation.replace(":id", encodeURIComponent(loadId));
