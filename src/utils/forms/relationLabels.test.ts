import { describe, expect, it } from "vitest";

import { driverLabel, numberedLabel } from "@/utils/forms/relationLabels";

describe("nhãn bản ghi trong ô chọn", () => {
  it("tài xế hiện tên kèm email, không hiện id khi đã có tên", () => {
    expect(driverLabel({ id: "d1", firstName: "Trần Văn", lastName: "Bình", email: "binh@congty.vn" }))
      .toBe("Trần Văn Bình (binh@congty.vn)");
    expect(driverLabel({ id: "d1", firstName: "Trần Văn" })).toBe("Trần Văn");
    expect(driverLabel({ id: "d1", email: "binh@congty.vn" })).toBe("binh@congty.vn");
  });

  it("đơn hàng và chuyến hiện số kèm tên", () => {
    expect(numberedLabel({ id: "l1", number: 1043, name: "Hà Nội – Hải Phòng" })).toBe("#1043 · Hà Nội – Hải Phòng");
    expect(numberedLabel({ id: "l1", number: 1043 })).toBe("#1043");
    expect(numberedLabel({ id: "l1" })).toBe("l1");
  });
});
