import { expect, it } from "vitest";

import { driverInitial, driverName } from "@/utils/drivers/driverDisplay";

it("ghi họ tên đầy đủ, thiếu tên thì ghi email", () => {
  expect(driverName({ firstName: "Nguyễn Văn", lastName: "An" })).toBe("Nguyễn Văn An");
  expect(driverName({ email: "an@vi-du.vn", firstName: " ", lastName: "" })).toBe("an@vi-du.vn");
  expect(driverName({})).toBe("—");
});

it("ảnh đại diện lấy chữ đầu của tên, không phải của họ", () => {
  expect(driverInitial({ firstName: "Nguyễn Văn", lastName: "An" })).toBe("A");
  expect(driverInitial({ firstName: "Võ Thành", lastName: "đạt" })).toBe("Đ");
});
