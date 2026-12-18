import { describe, expect, it } from "vitest";

import { isLoadEditable, isLoadFinalStatus } from "@/utils/loads/loadMutability";

describe("loadMutability", () => {
  it.each(["DELIVERED", "CANCELLED", "COMPLETED", "delivered", "Cancelled"])("treats %s as final", (status) => {
    expect(isLoadFinalStatus(status)).toBe(true);
    expect(isLoadEditable({ status })).toBe(false);
  });

  it.each(["PENDING", "ASSIGNED", "IN_TRANSIT", undefined, null, ""])("keeps %s editable", (status) => {
    expect(isLoadFinalStatus(status)).toBe(false);
    expect(isLoadEditable({ status })).toBe(true);
  });

  it("keeps a record without data editable until it loads", () => {
    expect(isLoadEditable(undefined)).toBe(true);
  });
});
