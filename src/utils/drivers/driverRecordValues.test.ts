import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { DRIVER_RECORD_SECTIONS } from "@/constants/driverRecords";
import { activeFirst, maskedNumber, toFormValues, toRequestBody, visibleFields } from "@/utils/drivers/driverRecordValues";

const { fields: licenses } = DRIVER_RECORD_SECTIONS.licenses;
const { fields: accidents } = DRIVER_RECORD_SECTIONS.accidents;
const { fields: violations } = DRIVER_RECORD_SECTIONS.violations;

describe("driverRecordValues", () => {
  it("ngày cấp bằng lái gửi 0 giờ Việt Nam, đọc lên đúng ngày Việt Nam", () => {
    const body = toRequestBody(licenses, { issuedDate: dayjs("2026-08-14T15:20:00") }, undefined);
    expect(body.issuedDate).toBe("2026-08-14T00:00:00+07:00");

    const values = toFormValues(licenses, { issuedDate: "2026-08-13T17:00:00Z" });
    expect(dayjs(values.issuedDate as string).format("DD/MM/YYYY")).toBe("14/08/2026");
  });

  it("sửa mà không đổi gì thì gửi lại đúng giờ đang lưu", () => {
    const record = { id: "v1", violationDate: "2026-10-12T02:15:00Z", violationType: "Đỗ sai" };
    expect(toRequestBody(violations, toFormValues(violations, record), record)).toMatchObject({
      violationDate: "2026-10-12T09:15:00+07:00", violationType: "Đỗ sai",
    });
  });

  it("số bằng chưa đổi thì gửi trống để giữ số đang lưu, đổi thì gửi số mới", () => {
    const record = { id: "l1", licenseNumber: "****4821" };
    expect(toRequestBody(licenses, { licenseNumber: "****4821" }, record).licenseNumber).toBeNull();
    expect(toRequestBody(licenses, { licenseNumber: " 790215009999 " }, record).licenseNumber).toBe("790215009999");
    expect(toRequestBody(licenses, { licenseNumber: "790215004821" }, undefined).licenseNumber).toBe("790215004821");
  });

  it("trả lời Không thì xóa các ô phụ thuộc, không gửi lại giá trị cũ", () => {
    const record = { anyInjuries: true, id: "a1", numberOfInjuries: 2 };
    expect(toRequestBody(accidents, { anyInjuries: false }, record).numberOfInjuries).toBeNull();
    expect(toRequestBody(accidents, { anyInjuries: true, numberOfInjuries: 3 }, record).numberOfInjuries).toBe(3);
  });

  it("ô để trống gửi null, ô chỉ dành cho lúc sửa không có trong bản ghi mới", () => {
    const body = toRequestBody(licenses, { issuedPlace: "   " }, undefined);
    expect(body.issuedPlace).toBeNull();
    expect(body).not.toHaveProperty("active");
    expect(visibleFields(licenses, false).map(({ key }) => key)).not.toContain("active");
    expect(visibleFields(licenses, true).map(({ key }) => key)).toContain("active");
  });

  it("che số và xếp mục đang dùng, mục chính lên đầu", () => {
    expect([maskedNumber("****4821"), maskedNumber("790215004821"), maskedNumber(null)]).toEqual(["•••• 4821", "•••• 4821", "—"]);
    const items = [{ active: false, id: 1 }, { active: true, id: 2 }, { active: true, id: 3, primary: true }];
    expect(activeFirst(items).map(({ id }) => id)).toEqual([3, 2, 1]);
  });
});
