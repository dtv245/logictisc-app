import { describe, expect, it } from "vitest";

import { missingLicenseClass } from "@/utils/drivers/licenseClass";

describe("missingLicenseClass", () => {
  it.each([
    ["C1", 8000, "C"],
    ["b", 5000, "C1"],
    ["C", 10000, null],
    ["C1", 7500, null],
    ["B", 3500, null],
  ])("bằng %s với xe chở %i kg", (licenseClass, capacity, needed) => {
    expect(missingLicenseClass(licenseClass, capacity)).toBe(needed);
  });

  it("chưa biết hạng, chưa biết tải trọng hoặc hạng lạ thì không kết luận", () => {
    expect(missingLicenseClass(undefined, 8000)).toBeNull();
    expect(missingLicenseClass("C1", null)).toBeNull();
    expect(missingLicenseClass("FC", 20000)).toBeNull();
  });
});
