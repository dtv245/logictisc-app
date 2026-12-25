import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import { DATE_DISPLAY_FORMAT, isoDateFieldProps, localDateFieldProps } from "@/utils/forms/dateField";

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
});
