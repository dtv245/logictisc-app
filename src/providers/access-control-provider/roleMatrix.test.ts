/**
 * Kiểm thử các hàng nhạy cảm của role matrix và hành vi fail-closed.
 */

import { describe, expect, it } from "vitest";

import type { JwtRole } from "@/providers/access-control-provider/jwtRoles";
import { canJwtRolesAccess, rolesCan } from "@/providers/access-control-provider/roleMatrix";

const can = (
  role: JwtRole,
  resource: string,
  action: string,
): boolean => canJwtRolesAccess([role], resource, action);

describe("canJwtRolesAccess", () => {
  it("limits roles to ADMIN and employee CRUD to ADMIN/DISPATCHER", () => {
    expect(can("OWNER", "roles", "create")).toBe(false);
    expect(can("ADMIN", "roles", "create")).toBe(true);
    expect(can("DISPATCHER", "employees", "create")).toBe(true);
    expect(can("MANAGER", "roles", "list")).toBe(false);
    expect(can("DRIVER", "employees", "list")).toBe(false);
  });

  it("allows backend CORE roles and denies legacy finance aliases", () => {
    expect(can("MANAGER", "customers", "delete")).toBe(false);
    expect(can("DISPATCHER", "customers", "list")).toBe(true);
  });

  it("separates finance read and write roles", () => {
    expect(can("DISPATCHER", "invoices", "show")).toBe(false);
    expect(can("ACCOUNTANT", "invoices", "show")).toBe(true);
    expect(can("DISPATCHER", "payments", "create")).toBe(false);
    expect(can("MANAGER", "payments", "update")).toBe(false);
    expect(can("ACCOUNTANT", "payments", "update")).toBe(true);
    expect(can("ADMIN", "payments", "delete")).toBe(false);
    expect(can("DRIVER", "invoices", "list")).toBe(false);
  });

  it("restricts CORE and execution grants to their exact backend roles", () => {
    expect(can("DRIVER", "loads", "show")).toBe(false);
    expect(can("ACCOUNTANT", "loads", "show")).toBe(true);
    expect(can("ACCOUNTANT", "trips", "list")).toBe(false);
    expect(can("DRIVER", "trips", "list")).toBe(false);
    expect(can("DRIVER", "loads", "pickup")).toBe(false);
    expect(can("DRIVER", "loads", "deliver")).toBe(false);
  });

  it("denies DRIVER mutations and transitions reserved for dispatch roles", () => {
    expect(can("DRIVER", "loads", "dispatch")).toBe(false);
    expect(can("DRIVER", "trips", "complete")).toBe(false);
    expect(can("DISPATCHER", "trips", "complete")).toBe(true);
    expect(can("SUPERADMIN", "loads", "complete")).toBe(false);
  });

  it("applies document, truck and driver-view boundaries", () => {
    expect(can("DRIVER", "documents", "upload")).toBe(false);
    expect(can("DISPATCHER", "documents", "read")).toBe(true);
    expect(can("DRIVER", "documents", "delete")).toBe(false);
    expect(can("DISPATCHER", "trucks", "delete")).toBe(true);
    expect(can("DRIVER", "drivers", "list")).toBe(false);
  });

  it("denies document download/upload because neither backend route exists", () => {
    // DocumentController: @GetMapping list, @GetMapping("/{id}"), @DeleteMapping.
    // There is no file-content route and no @PostMapping.
    for (const role of ["ADMIN", "ACCOUNTANT", "DISPATCHER"] as const) {
      expect(can(role, "documents", "download")).toBe(false);
      expect(can(role, "documents", "upload")).toBe(false);
      expect(can(role, "documents", "create")).toBe(false);
    }
  });

  it("grants self-profile and payroll-profile routes only to their assigned roles", () => {
    expect(can("DRIVER", "drivers", "DRIVER_PROFILE_SELF_VIEW")).toBe(true);
    expect(can("DISPATCHER", "drivers", "DRIVER_PROFILE_SELF_VIEW")).toBe(false);
    expect(can("ADMIN", "drivers", "DRIVER_PAYROLL_PROFILE_VIEW")).toBe(true);
    expect(can("PAYROLL", "drivers", "DRIVER_PAYROLL_PROFILE_VIEW")).toBe(true);
    expect(can("PAYROLL_MANAGER", "drivers", "DRIVER_PAYROLL_PROFILE_VIEW")).toBe(true);
    expect(can("ACCOUNTANT", "drivers", "DRIVER_PAYROLL_PROFILE_VIEW")).toBe(false);
    expect(can("DISPATCHER", "drivers", "DRIVER_PAYROLL_PROFILE_VIEW")).toBe(false);
  });

  it("mirrors SecurityConfig exactly for every /api/terminals/** action", () => {
    // SecurityConfig.java: `"/api/terminals/**".hasAnyRole("ADMIN","ACCOUNTANT","DISPATCHER")`
    // — no per-method split and no legacy role hierarchy.
    const allowed: JwtRole[] = ["ADMIN", "ACCOUNTANT", "DISPATCHER"];
    const denied: JwtRole[] = [
      "SUPERADMIN",
      "OWNER",
      "MANAGER",
      "DRIVER",
      "PAYROLL",
      "PAYROLL_MANAGER",
    ];
    const actions = [
      "list",
      "show",
      "read",
      "create",
      "edit",
      "update",
      "delete",
    ];

    for (const action of actions) {
      for (const role of allowed) {
        expect(can(role, "terminals", action), `${role}:${action}`).toBe(true);
      }
      for (const role of denied) {
        expect(can(role, "terminals", action), `${role}:${action}`).toBe(
          false,
        );
      }
    }
  });

  it("keeps ACCOUNTANT and DISPATCHER terminal writes visible instead of blocking them", () => {
    expect(can("ACCOUNTANT", "terminals", "create")).toBe(true);
    expect(can("ACCOUNTANT", "terminals", "delete")).toBe(true);
    expect(can("DISPATCHER", "terminals", "delete")).toBe(true);
  });

  it("allows every role the contracted collaboration and inspection actions", () => {
    expect(can("DRIVER", "inspections", "create")).toBe(false);
    expect(can("ADMIN", "inspections", "create")).toBe(true);
    expect(can("DRIVER", "messages", "send")).toBe(true);
    expect(
      can("DRIVER", "notifications", "mark-all-read"),
    ).toBe(true);
  });

  it("mirrors BE-034: DISPATCHER reads operations reports but not financial ones", () => {
    // SecurityConfig: GET /api/reports/operations/** is widened to DISPATCHER;
    // every other /api/reports/** route stays finance-only.
    expect(can("DISPATCHER", "reports", "OPERATIONS_VIEW")).toBe(true);
    expect(can("ADMIN", "reports", "OPERATIONS_VIEW")).toBe(true);
    expect(can("ACCOUNTANT", "reports", "OPERATIONS_VIEW")).toBe(true);
    expect(can("PAYROLL", "reports", "OPERATIONS_VIEW")).toBe(true);
    expect(can("PAYROLL_MANAGER", "reports", "OPERATIONS_VIEW")).toBe(true);
    expect(can("DRIVER", "reports", "OPERATIONS_VIEW")).toBe(false);

    for (const role of ["DISPATCHER", "DRIVER"] as const) {
      expect(can(role, "reports", "EXECUTIVE_VIEW")).toBe(false);
      expect(can(role, "reports", "FINANCIAL_VIEW")).toBe(false);
    }
    for (const role of [
      "ADMIN",
      "ACCOUNTANT",
      "PAYROLL",
      "PAYROLL_MANAGER",
    ] as const) {
      expect(can(role, "reports", "EXECUTIVE_VIEW")).toBe(true);
      expect(can(role, "reports", "FINANCIAL_VIEW")).toBe(true);
    }
  });

  it("denies legacy authorities finance access without a backend grant", () => {
    expect(can("SUPERADMIN", "settlements", "list")).toBe(false);
    expect(can("OWNER", "settlements", "SETTLEMENT_CALCULATE")).toBe(false);
    expect(can("MANAGER", "payroll", "PAYROLL_VIEW")).toBe(false);
    expect(can("DISPATCHER", "settlements", "list")).toBe(false);
    expect(can("DRIVER", "settlements", "list")).toBe(false);
  });

  it("fails closed for unknown resource/action even for SUPERADMIN", () => {
    expect(can("SUPERADMIN", "dashboard", "list")).toBe(false);
    expect(can("SUPERADMIN", "loads", "invented-action")).toBe(false);
    expect(canJwtRolesAccess([], "loads", "list")).toBe(false);
  });
});

describe("rolesCan (DUP-07)", () => {
  it("answers page-level driver checks from the role matrix", () => {
    expect(rolesCan(["ADMIN"], "drivers", "DRIVER_FULL_PROFILE_VIEW")).toBe(true);
    expect(rolesCan(["DISPATCHER"], "drivers", "DRIVER_FULL_PROFILE_VIEW")).toBe(false);
    expect(rolesCan(["PAYROLL_MANAGER"], "drivers", "DRIVER_PAYROLL_PROFILE_VIEW")).toBe(true);
    expect(rolesCan(["DISPATCHER"], "drivers", "edit")).toBe(true);
    expect(rolesCan(["DRIVER"], "drivers", "DRIVER_PROFILE_SELF_VIEW")).toBe(true);
    expect(rolesCan(undefined, "drivers", "show")).toBe(false);
  });
});
