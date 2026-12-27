import { describe, expect, it } from "vitest";

import { driverLabel, numberedLabel, relationLabel } from "@/utils/forms/relationLabels";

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

  it("ô lọc hiện biển số, số kèm tên hoặc họ tên, có gì hiện nấy", () => {
    expect(relationLabel({ id: "t1", licensePlate: "51D-117.03", number: "XE-01" })).toBe("51D-117.03");
    expect(relationLabel({ id: "t1", licensePlate: " ", number: "XE-01" })).toBe("XE-01");
    expect(relationLabel({ id: "l1", number: 1043, name: "Nước giải khát" })).toBe("1043 · Nước giải khát");
    expect(relationLabel({ id: "e1", firstName: "Lê Thị", lastName: "Lan" })).toBe("Lê Thị Lan");
    expect(relationLabel({ id: "x1" })).toBe("x1");
  });
});
