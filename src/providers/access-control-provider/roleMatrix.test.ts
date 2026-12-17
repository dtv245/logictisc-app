import { describe, expect, it } from "vitest";
import { rolesCan } from "@/providers/access-control-provider/roleMatrix";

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
