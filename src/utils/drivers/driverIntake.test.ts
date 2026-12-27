import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { driverBody, groupBody, intakeChecklist, isGroupFilled, splitFullName } from "@/utils/drivers/driverIntake";

const today = dayjs("2026-12-27");
const day = dayjs("2026-01-12");
const FULL = {
  email: "phat@vi-du.vn",
  fullName: "Huỳnh Tấn Phát",
  groups: {
    contracts: { contractNumber: "HD-01", contractType: "INDEFINITE", effectiveDate: day, signedDate: day },
    "health-checks": { checkedDate: day, conclusion: "FIT", expiryDate: dayjs("2027-01-12"), facility: "Bệnh viện Thủ Đức" },
    licenses: { expiryDate: dayjs("2029-08-14"), issuedDate: day, licenseClass: "C", licenseNumber: "790215004821" },
  },
  phoneNumber: "0935 662 180",
};
const states = (values: Parameters<typeof intakeChecklist>[0], options = {}) =>
  Object.fromEntries(
    intakeChecklist(values, { canViewHr: true, isClassTooLow: false, today, ...options }).map(({ key, state }) => [key, state]),
  );

describe("driverIntake", () => {
  it("tách tên theo cách viết của người Việt", () => {
    expect(splitFullName("  Huỳnh  Tấn Phát ")).toEqual({ firstName: "Huỳnh Tấn", lastName: "Phát" });
  });

  it("thân tạo tài xế chỉ có phần của tài xế, lương theo km đổi sang dặm", () => {
    expect(driverBody({ ...FULL, joinedDate: "2026-12-27", salaryAmount: 3000, salaryCurrency: "VND", salaryType: "PER_MILE" })).toEqual({
      email: "phat@vi-du.vn", firstName: "Huỳnh Tấn", joinedDate: "2026-12-27", lastName: "Phát", phoneNumber: "0935 662 180",
      salaryAmount: 4828.03, salaryCurrency: "VND", salaryType: "PER_MILE", status: "ACTIVE",
    });
  });

  it("thân từng nhóm có đủ giá trị mặc định mà backend bắt buộc", () => {
    expect(groupBody("licenses", FULL.groups.licenses)).toMatchObject({
      expiryDate: "2029-08-14T00:00:00+07:00", issuingCountry: "VN", licenseNumber: "790215004821",
    });
    expect(groupBody("emergency-contacts", { fullName: "Mai" })).toMatchObject({ fullName: "Mai", primary: true });
    expect(groupBody("contracts", FULL.groups.contracts)).toMatchObject({ expiryDate: null, signedDate: "2026-01-12" });
  });

  it("nhóm chỉ có ô trống thì coi như chưa nhập", () => {
    expect(isGroupFilled(undefined)).toBe(false);
    expect(isGroupFilled({ fullName: "  ", phoneNumber: undefined })).toBe(false);
    expect(isGroupFilled({ fullName: "Mai" })).toBe(true);
  });

  it("đủ hết thì mọi mục đạt; người không xem được hợp đồng thì không bị đòi hợp đồng", () => {
    expect(Object.values(states(FULL)).every((state) => state === "ok")).toBe(true);
    expect(states(FULL, { canViewHr: false })).not.toHaveProperty("contract");
  });

  it("form trống thì thiếu hết", () => {
    expect(new Set(Object.values(states({})))).toEqual(new Set(["missing"]));
  });

  it("giấy hết hạn, khám không đạt hoặc bằng thấp hơn xe cần là không đạt", () => {
    const { groups } = FULL;
    expect(states({ ...FULL, groups: { ...groups, licenses: { ...groups.licenses, expiryDate: dayjs("2026-12-26") } } }).licenseExpiry).toBe("bad");
    expect(states({ ...FULL, groups: { ...groups, licenses: { ...groups.licenses, expiryDate: today } } }).licenseExpiry).toBe("ok");
    expect(states({ ...FULL, groups: { ...groups, "health-checks": { ...groups["health-checks"], conclusion: "UNFIT" } } }).health).toBe("bad");
    expect(states(FULL, { isClassTooLow: true }).licenseClass).toBe("bad");
  });
});
