import { describe, expect, it } from "vitest";

import { parseDispatchEvidence } from "@/utils/tms-flow/dispatchEvidence";

describe("parseDispatchEvidence", () => {
  it("tách từng xe, tài xế và lý do, không vỡ ở dấu chấm trong biển số hay giờ", () => {
    const rows = parseDispatchEvidence(
      "Xe 51D-064.92 chưa có tọa độ vị trí hiện tại. "
        + "Bản ghi HOS của tài xế Trần Quốc Bảo đã quá hạn (cập nhật lần cuối: 2026-12-20T08:00:00.5Z). "
        + "Chưa có đơn giá lương hiệu lực có thể tính từ tuyến dự kiến cho tài xế Lê Minh Tuấn.",
    );
    expect(rows.map(({ reason, subject }) => [reason, subject])).toEqual([
      ["noPosition", "51D-064.92"],
      ["oldHours", "Trần Quốc Bảo"],
      ["noPay", "Lê Minh Tuấn"],
    ]);
  });

  it("giữ nguyên câu lạ và bỏ qua khi không có gì", () => {
    expect(parseDispatchEvidence("Chưa cấu hình dịch vụ định tuyến.")).toEqual([
      { text: "Chưa cấu hình dịch vụ định tuyến" },
    ]);
    expect(parseDispatchEvidence(null)).toEqual([]);
  });
});
