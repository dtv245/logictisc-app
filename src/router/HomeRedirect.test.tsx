/** Người vừa đăng nhập phải tới một trang họ được xem, không gặp 403. */
import { Refine, type AuthProvider } from "@refinedev/core";
import { render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Outlet, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { driverProfileRoutes } from "@/constants/driverProfileRoutes";
import { JWT_ROLES } from "@/constants/roles";
import { routes } from "@/constants/routes";
import { initializeAppI18n } from "@/locales";
import { createAccessControlProvider } from "@/providers/access-control-provider";
import { AppRouter } from "@/router/AppRouter";
import type { JwtRole } from "@/types/roles/roles.types";

vi.mock("@/components/layout/AppLayout", () => ({ AppLayout: () => <Outlet /> }));
vi.mock("@/pages/dashboard/OperationsDashboardPage", () => ({
  OperationsDashboardPage: () => <h1>Mounted page</h1>,
}));
vi.mock("@/pages/settings/SettingsPage", () => ({
  SettingsPage: () => <h1>Mounted page</h1>,
}));

const HOME_BY_ROLE: Record<JwtRole, string> = {
  ADMIN: routes.tmsFlow.root,
  ACCOUNTANT: routes.tmsFlow.root,
  DISPATCHER: routes.tmsFlow.root,
  PAYROLL: driverProfileRoutes.attendance,
  PAYROLL_MANAGER: driverProfileRoutes.attendance,
  DRIVER: routes.settings,
};

const CurrentPath = () => (
  <output aria-label="Current path">{useLocation().pathname}</output>
);

const renderSignedIn = async (roles: readonly JwtRole[], entry: string) => {
  const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
  const authProvider: AuthProvider = {
    check: async () => ({ authenticated: true }),
    getIdentity: async () => ({ id: "1", roles, tenantKey: "tenant-mock" }),
    login: async () => ({ success: true }),
    logout: async () => ({ success: true }),
    onError: async () => ({}),
  };
  render(
    <MemoryRouter
      future={{ v7_relativeSplatPath: true, v7_startTransition: true }}
      initialEntries={[entry]}
    >
      <I18nextProvider i18n={i18n}>
        <Refine
          accessControlProvider={createAccessControlProvider({ getJwtRoles: async () => roles })}
          authProvider={authProvider}
          options={{ reactQuery: { clientConfig: { defaultOptions: { queries: { retry: false } } } } }}
        >
          <CurrentPath />
          <AppRouter
            resourcePageRoutes={[
              {
                action: "ATTENDANCE_VIEW",
                component: () => <h1>Mounted page</h1>,
                path: driverProfileRoutes.attendance,
                resource: "drivers",
              },
            ]}
          />
        </Refine>
      </I18nextProvider>
    </MemoryRouter>,
  );
};

describe("HomeRedirect", () => {
  it.each(JWT_ROLES)("mở được trang đầu cho vai trò %s", async (role) => {
    await renderSignedIn([role], routes.login);

    expect(await screen.findByRole("heading", { name: "Mounted page" })).toBeInTheDocument();
    expect(screen.getByLabelText("Current path")).toHaveTextContent(HOME_BY_ROLE[role]);
    expect(screen.queryByText("403")).not.toBeInTheDocument();
  });

  it("vào từ địa chỉ gốc cũng tới trang đầu theo quyền", async () => {
    await renderSignedIn(["PAYROLL"], routes.home);

    expect(await screen.findByRole("heading", { name: "Mounted page" })).toBeInTheDocument();
    expect(screen.getByLabelText("Current path")).toHaveTextContent(driverProfileRoutes.attendance);
  });

  it("dùng mục cao nhất trong menu khi một người có nhiều vai trò", async () => {
    await renderSignedIn(["PAYROLL", "DISPATCHER"], routes.login);

    expect(await screen.findByRole("heading", { name: "Mounted page" })).toBeInTheDocument();
    expect(screen.getByLabelText("Current path")).toHaveTextContent(routes.tmsFlow.root);
  });

  it("vẫn chặn trang không có quyền khi mở thẳng địa chỉ", async () => {
    await renderSignedIn(["PAYROLL"], routes.tmsFlow.root);

    expect(await screen.findByText("403")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Mounted page" })).not.toBeInTheDocument();
  });
});
