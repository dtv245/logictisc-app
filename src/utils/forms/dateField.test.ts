import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { calendarDateFieldProps, DATE_DISPLAY_FORMAT, isoDateFieldProps, localDateFieldProps } from "@/utils/forms/dateField";

describe("dateField", () => {
  it("chuỗi ISO từ backend hiện thành DD/MM/YYYY", () => {
    const { value } = isoDateFieldProps.getValueProps("2026-05-01T00:00:00");
    expect(value?.format(DATE_DISPLAY_FORMAT)).toBe("01/05/2026");
  });

  it.each([undefined, null, "", "không phải ngày"])("%j thì ô ngày để trống", (raw) => {
    expect(isoDateFieldProps.getValueProps(raw)).toEqual({ value: undefined });
  });

  it("ngày chọn được lưu đúng kiểu backend nhận", () => {
    const picked = dayjs("2026-05-01T08:30:00");
    expect(isoDateFieldProps.normalize(picked)).toBe(picked.toISOString());
    expect(localDateFieldProps.normalize(picked)).toBe("2026-05-01");
  });

  it("xóa ngày giữ giá trị rỗng", () => {
    expect(isoDateFieldProps.normalize(null)).toBeNull();
  });

  it("hạn trả là một ngày: chọn lúc sáng sớm vẫn lưu và hiện đúng ngày đó", () => {
    const saved = calendarDateFieldProps.normalize(dayjs("2027-01-30T00:30:00"));
    expect(saved).toBe("2027-01-30T00:00:00Z");
    expect(calendarDateFieldProps.getValueProps(saved).value?.format(DATE_DISPLAY_FORMAT)).toBe("30/01/2027");
    expect(calendarDateFieldProps.normalize(null)).toBeNull();
  });
});
