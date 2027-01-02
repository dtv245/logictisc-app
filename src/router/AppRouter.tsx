import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED } from "@/api/payroll/payroll.api";
import type { PayslipDownloader } from "@/api/payslips/payslip.api";
/**
 * Khai báo route tree cho auth, tenant guard và resource pages.
 */

import { createElement, lazy, Suspense, type ReactNode } from "react";
import { Authenticated, CanAccess } from "@refinedev/core";
import {
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { useFeatureFlag } from "@/config/useFeatureFlag";
import { routes } from "@/constants/routes";
import { readBackgroundLocation } from "@/utils/router/backgroundLocation";
import { type ReadyBootstrapState } from "@/pages/diagnostics/DiagnosticsPage";
import { DiagnosticsPage } from "@/pages/diagnostics/DiagnosticsPage";
import {
  appResourcePageRoutes,
  type ResourcePageRoute,
} from "@/resources/registry";
import { FullPageLoader } from "@/router/FullPageLoader";
import { LegacyDispatchLink } from "@/router/LegacyDispatchLink";
import { ProtectedRoute } from "@/router/ProtectedRoute";
import { TenantGuard } from "@/router/TenantGuard";

// Lazy-load các page lớn để auth/diagnostics shell không phải tải toàn bộ CRUD
// bundle trước khi biết người dùng được phép vào phần nghiệp vụ hay không.
const MainLayout = lazy(() =>
  import("@/components/layout/AppLayout").then((module) => ({
    default: module.AppLayout,
  })),
);
const LoginPage = lazy(() =>
  import("@/pages/auth/LoginPage").then((module) => ({
    default: module.LoginPage,
  })),
);
const HomeRedirect = lazy(() =>
  import("@/router/HomeRedirect").then((module) => ({
    default: module.HomeRedirect,
  })),
);
const LarkCallbackPage = lazy(() =>
  import("@/pages/auth/LarkCallbackPage").then((module) => ({
    default: module.LarkCallbackPage,
  })),
);
const ProfitabilityPage = lazy(() =>
  import("@/pages/profitability/ProfitabilityPage").then((module) => ({ default: module.ProfitabilityPage })),
);
const ReportsPage = lazy(() =>
  import("@/pages/dashboard/ReportsPage").then((module) => ({ default: module.ReportsPage })),
);
const PayslipShowPage = lazy(() => import("@/pages/payslips/PayslipShow").then((module) => ({ default: module.PayslipShow })));
const PayrollEntryPage = lazy(() => import("@/pages/payroll/PayrollEntryPage").then((module) => ({ default: module.PayrollEntryPage })));
const PayrollReconciliationPage = lazy(() => import("@/pages/payroll/PayrollReconciliationPage").then((module) => ({ default: module.PayrollReconciliationPage })));
const PayrollRunShowPage = lazy(() => import("@/pages/payroll/PayrollRunShow").then((module) => ({ default: module.PayrollRunShow })));
const ShippingConfirmationPage = lazy(() =>
  import("@/pages/loads/ShippingConfirmationPage").then((module) => ({ default: module.ShippingConfirmationPage })),
);
const TmsFlowRoot = lazy(() =>
  import("@/router/TmsFlowRoot").then((module) => ({
    default: module.TmsFlowRoot,
  })),
);
const TmsOperationsDashboardPage = lazy(() =>
  import("@/pages/dashboard/OperationsDashboardPage").then((module) => ({
    default: module.OperationsDashboardPage,
  })),
);
const TmsDispatchLayout = lazy(() =>
  import("@/pages/tms-flow/DispatchLayout").then((module) => ({ default: module.DispatchLayout })),
);
const TmsDispatchPage = lazy(() =>
  import("@/pages/tms-flow/DispatchPage").then((module) => ({ default: module.DispatchPage })),
);
const TmsLiveTrackingPage = lazy(() =>
  import("@/pages/tms-flow/LiveTrackingPage").then((module) => ({ default: module.LiveTrackingPage })),
);
const TmsShipmentRedirectPage = lazy(() =>
  import("@/router/ShipmentRedirectPage").then((module) => ({
    default: module.ShipmentRedirectPage,
  })),
);
const SettlementListPage = lazy(() =>
  import("@/pages/settlements/SettlementList").then((module) => ({
    default: module.SettlementList,
  })),
);
const SettlementShowPage = lazy(() =>
  import("@/pages/settlements/SettlementShow").then((module) => ({ default: module.SettlementShow })),
);
const SettlementPrintPage = lazy(() =>
  import("@/pages/settlements/SettlementPrint").then((module) => ({ default: module.SettlementPrint })),
);
const DriverPayPolicyListPage = lazy(() =>
  import("@/pages/settlements/DriverPayPolicyList").then((module) => ({
    default: module.DriverPayPolicyList,
  })),
);
const DriverPayPolicyShowPage = lazy(() =>
  import("@/pages/settlements/DriverPayPolicyShow").then((module) => ({
    default: module.DriverPayPolicyShow,
  })),
);
const SelectTenantPage = lazy(() =>
  import("@/pages/tenant/SelectTenantPage").then((module) => ({
    default: module.SelectTenantPage,
  })),
);
const ForbiddenPage = lazy(() =>
  import("@/pages/errors/ForbiddenPage").then((module) => ({
    default: module.ForbiddenPage,
  })),
);
const DriverTripRoot = lazy(() => import("@/pages/driver-trip/DriverTripRoot").then((module) => ({ default: module.DriverTripRoot })));
const DriverTripHome = lazy(() => import("@/pages/driver-trip/DriverTripHome").then((module) => ({ default: module.DriverTripHome })));
const DriverStopPage = lazy(() => import("@/pages/driver-trip/DriverStopPage").then((module) => ({ default: module.DriverStopPage })));
const DriverIncidentPage = lazy(() => import("@/pages/driver-trip/DriverIncidentPage").then((module) => ({ default: module.DriverIncidentPage })));
const DriverProofPage = lazy(() => import("@/pages/driver-trip/DriverProofPage").then((module) => ({ default: module.DriverProofPage })));
const AiSettingsPage = lazy(() => import("@/pages/settings/AiSettingsPage").then((module) => ({ default: module.AiSettingsPage })));
const LarkSettingsPage = lazy(() => import("@/pages/settings/LarkSettingsPage").then((module) => ({ default: module.LarkSettingsPage })));
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage").then((module) => ({ default: module.SettingsPage })));
const NotFoundPage = lazy(() =>
  import("@/pages/errors/NotFoundPage").then((module) => ({
    default: module.NotFoundPage,
  })),
);
const LoadCreateDrawer = lazy(() =>
  import("@/pages/loads/create").then((module) => ({ default: module.LoadCreate })),
);
const LoadEditDrawer = lazy(() =>
  import("@/pages/loads/edit").then((module) => ({ default: module.LoadEdit })),
);
const TripCreateDrawer = lazy(() =>
  import("@/pages/trips/create").then((module) => ({ default: module.TripCreate })),
);
const TripEditDrawer = lazy(() =>
  import("@/pages/trips/edit").then((module) => ({ default: module.TripEdit })),
);

const DrawerRoutes = () => (
  <Suspense fallback={null}>
    <Routes>
      <Route element={<ProtectedRoute />}>
        <Route element={<TenantGuard />}>
          {getResourceCapabilities("loads").create ? (
            <Route
              path={routes.resources.loads.create}
              element={
                <ResourceAccessBoundary action="create" resource="loads">
                  <LoadCreateDrawer inDrawer />
                </ResourceAccessBoundary>
              }
            />
          ) : null}
          {getResourceCapabilities("loads").edit ? (
            <Route
              path={routes.resources.loads.edit}
              element={
                <ResourceAccessBoundary action="edit" resource="loads">
                  <LoadEditDrawer inDrawer />
                </ResourceAccessBoundary>
              }
            />
          ) : null}
          {getResourceCapabilities("trips").create ? (
            <Route
              path={routes.resources.trips.create}
              element={
                <ResourceAccessBoundary action="create" resource="trips">
                  <TripCreateDrawer inDrawer />
                </ResourceAccessBoundary>
              }
            />
          ) : null}
          {getResourceCapabilities("trips").edit ? (
            <Route
              path={routes.resources.trips.edit}
              element={
                <ResourceAccessBoundary action="edit" resource="trips">
                  <TripEditDrawer inDrawer />
                </ResourceAccessBoundary>
              }
            />
          ) : null}
        </Route>
      </Route>
    </Routes>
  </Suspense>
);

export interface AppRouterProps {
  download?: PayslipDownloader;
  diagnosticsState?: ReadyBootstrapState;
  resourcePageRoutes?: readonly ResourcePageRoute[];
}

interface ResourceAccessBoundaryProps {
  action: string;
  children: ReactNode;
  fallback?: ReactNode;
  resource: string;
}

/** Enforces Refine authorization even when a business URL is entered directly. */
export const ResourceAccessBoundary = ({
  action,
  children,
  fallback = <ForbiddenPage />,
  resource,
}: ResourceAccessBoundaryProps) => (
  <CanAccess action={action} fallback={fallback} resource={resource}>
    {children}
  </CanAccess>
);

export const AppRouter = ({
  download,
  diagnosticsState,
  resourcePageRoutes = appResourcePageRoutes,
}: AppRouterProps) => {
  // Cờ tắt thì không có route, địa chỉ rơi xuống trang 404 chung.
  const hasDriverTrip = useFeatureFlag("driverTripLink");
  const hasLarkSettings = useFeatureFlag("larkSettings");
  const location = useLocation();
  const backgroundLocation = readBackgroundLocation(location);

  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes location={backgroundLocation ?? location}>
        <Route
          index
          element={<Navigate to={routes.login} replace />}
        />
        {diagnosticsState ? (
          <Route
            path={routes.diagnostics}
            element={<DiagnosticsPage state={diagnosticsState} />}
          />
        ) : null}
        <Route
          element={
            // Nhánh guest chỉ render Outlet khi chưa đăng nhập; user đã có phiên
            // truy cập /login sẽ được đưa tới mục đầu tiên họ được xem.
            <Authenticated
              key="guest"
              fallback={<Outlet />}
              loading={<FullPageLoader />}
            >
              <HomeRedirect />
            </Authenticated>
          }
        >
          <Route path={routes.login} element={<LoginPage />} />
        </Route>

        {/* Callback nằm ngoài guest guard vì tại thời điểm này OIDC session chưa
            được hoàn tất để Authenticated có thể xác nhận người dùng. */}
        <Route path={routes.callback} element={<LarkCallbackPage />} />
        <Route path={routes.forbidden} element={<ForbiddenPage />} />
        <Route path={routes.notFound} element={<NotFoundPage />} />

        {/* Tài xế không có tài khoản: mã trong link chỉ mở đúng một chuyến. */}
        {hasDriverTrip ? (
          <Route path={routes.driverTrip} element={<DriverTripRoot />}>
            <Route index element={<DriverTripHome />} />
            <Route path="incident" element={<DriverIncidentPage />} />
            <Route path="stops/:stopId" element={<DriverStopPage />} />
            <Route path="stops/:stopId/proof" element={<DriverProofPage />} />
          </Route>
        ) : null}

        <Route element={<ProtectedRoute />}>
          <Route path={routes.selectTenant} element={<SelectTenantPage />} />

          <Route element={<TenantGuard />}>
            <Route
              path={routes.resources.loads.shippingConfirmation}
              element={
                <ResourceAccessBoundary action="show" resource="loads">
                  <ShippingConfirmationPage />
                </ResourceAccessBoundary>
              }
            />
            <Route
              path={routes.resources.settlements.print}
              element={
                <ResourceAccessBoundary action="SETTLEMENT_VIEW" resource="settlements">
                  <SettlementPrintPage />
                </ResourceAccessBoundary>
              }
            />
            <Route element={<MainLayout />}>
              <Route path={routes.settings} element={<SettingsPage />} />
              <Route
                path={routes.aiSettings}
                element={
                  <ResourceAccessBoundary action="AI_SETTINGS_VIEW" resource="settings">
                    <AiSettingsPage />
                  </ResourceAccessBoundary>
                }
              />
              {hasLarkSettings ? (
                <Route
                  path={routes.larkSettings}
                  element={
                    <ResourceAccessBoundary action="LARK_SETTINGS_VIEW" resource="settings">
                      <LarkSettingsPage />
                    </ResourceAccessBoundary>
                  }
                />
              ) : null}
              {/* TMS là màn vận hành duy nhất; /dashboard và /operations cũ đã bỏ. */}
              <Route
                path={routes.tmsFlow.root}
                element={
                  <ResourceAccessBoundary action="list" resource="loads">
                    <TmsFlowRoot />
                  </ResourceAccessBoundary>
                }
              >
                <Route index element={<TmsOperationsDashboardPage />} />
                {/* Ba tab của Điều phối chung một trang cha, nên chuyển tab không dựng lại bản đồ. */}
                <Route element={<TmsDispatchLayout />}>
                  <Route path="dispatch" element={<LegacyDispatchLink><TmsDispatchPage /></LegacyDispatchLink>} />
                  <Route path="live-tracking" element={<TmsLiveTrackingPage />} />
                </Route>
                <Route path="approvals" element={<LegacyDispatchLink />} />
                {/* Link cũ: chi tiết lô hàng đã gộp vào hồ sơ Load (tab Điều phối). */}
                <Route path="shipments/:shipmentId" element={<TmsShipmentRedirectPage />} />
              </Route>
              <Route path={routes.profitability} element={
                <ResourceAccessBoundary resource="profitability" action="PROFITABILITY_VIEW">
                  <ProfitabilityPage />
                </ResourceAccessBoundary>
              } />
              <Route path={routes.reports} element={
                <ResourceAccessBoundary resource="reports" action="FINANCIAL_VIEW">
                  <ReportsPage />
                </ResourceAccessBoundary>
              } />
              <Route
                path={routes.resources.settlements.list}
                element={
                  <ResourceAccessBoundary action="SETTLEMENT_VIEW" resource="settlements">
                    <SettlementListPage />
                  </ResourceAccessBoundary>
                }
              />
              <Route
                path={routes.resources.settlements.show}
                element={<ResourceAccessBoundary resource="settlements" action="SETTLEMENT_VIEW"><SettlementShowPage /></ResourceAccessBoundary>}
              />
              <Route
                path={routes.resources.settlements.policies}
                element={
                  <ResourceAccessBoundary action="POLICY_VIEW" resource="driver-pay-policies">
                    <DriverPayPolicyListPage />
                  </ResourceAccessBoundary>
                }
              />
              <Route
                path={routes.resources.settlements.policyShow}
                element={
                  <ResourceAccessBoundary action="POLICY_VIEW" resource="driver-pay-policies">
                    <DriverPayPolicyShowPage />
                  </ResourceAccessBoundary>
                }
              />
              <Route path={routes.payslipShow} element={<ResourceAccessBoundary action="PAYSLIP_VIEW" resource="payslips"><PayslipShowPage download={download} /></ResourceAccessBoundary>} />
              <Route path={routes.payroll} element={<ResourceAccessBoundary action="PAYROLL_VIEW" resource="payroll"><PayrollEntryPage /></ResourceAccessBoundary>} />
              {PAYROLL_RECONCILIATION_CONTRACT_CONFIRMED && <Route path={routes.payrollReconciliation} element={<ResourceAccessBoundary action="PAYROLL_VIEW" resource="payroll"><PayrollReconciliationPage /></ResourceAccessBoundary>} />}
              <Route path={routes.payrollShow} element={<ResourceAccessBoundary action="PAYROLL_VIEW" resource="payroll"><PayrollRunShowPage download={download} /></ResourceAccessBoundary>} />
              {resourcePageRoutes.filter(({ resource, action }) => resource !== "conversations" && (action !== "create" || getResourceCapabilities(resource).create) && (action !== "edit" || getResourceCapabilities(resource).edit)).map(({ action, component, path, resource }) => (
                <Route
                  element={
                    <ResourceAccessBoundary
                      action={action}
                      resource={resource}
                    >
                      {createElement(component)}
                    </ResourceAccessBoundary>
                  }
                  key={path}
                  path={path}
                />
              ))}
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {backgroundLocation ? <DrawerRoutes /> : null}
    </Suspense>
  );
};
