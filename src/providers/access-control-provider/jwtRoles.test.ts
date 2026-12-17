/**
 * Kiểm thử contract chuẩn hóa JWT role từ Identity Server.
 */

import { describe, expect, it } from "vitest";

import { normalizeJwtRoles } from "@/providers/access-control-provider/jwtRoles";

describe("normalizeJwtRoles", () => {
  it("reads role and roles as scalar or list", () => {
    expect(
      normalizeJwtRoles("admin", ["dispatcher", "DRIVER"]),
    ).toEqual(["DISPATCHER", "DRIVER", "ADMIN"]);
  });

  it("normalizes Spring prefixes but rejects semantic SUPER_ADMIN aliases", () => {
    expect(
      normalizeJwtRoles("ROLE_SUPER_ADMIN", [
        "ROLE_ACCOUNTANT",
        "ROLE_DRIVER",
      ]),
    ).toEqual(["DRIVER", "ACCOUNTANT"]);
  });

  it("deduplicates roles and drops blank, non-string or unknown claims", () => {
    expect(
      normalizeJwtRoles(["payroll", "PAYROLL", "", 123], [
        "tenant_admin",
        null,
      ]),
    ).toEqual(["PAYROLL"]);
  });

  it("keeps backend finance authorities and drops the removed SUPERADMIN/OWNER/MANAGER roles", () => {
    expect(normalizeJwtRoles("OWNER", [
      "ROLE_SUPERADMIN", "MANAGER", "ROLE_ADMIN", "ACCOUNTANT", "ROLE_PAYROLL", "ROLE_PAYROLL_MANAGER",
    ])).toEqual(["ADMIN", "ACCOUNTANT", "PAYROLL", "PAYROLL_MANAGER"]);
    expect(normalizeJwtRoles(["SUPERADMIN", "OWNER", "MANAGER"], null)).toEqual([]);
  });

  it("does not grant a semantic legacy alias or a fallback role", () => {
    expect(normalizeJwtRoles(null, ["ROLE_ACCOUNTANT"])).toEqual(["ACCOUNTANT"]);
    expect(normalizeJwtRoles(null, ["ROLE_ADMIN"])).toEqual(["ADMIN"]);
    expect(normalizeJwtRoles(null, ["ROLE_UNKNOWN", "EMPLOYEE", "TENANT_ADMIN"])).toEqual([]);
  });
});
