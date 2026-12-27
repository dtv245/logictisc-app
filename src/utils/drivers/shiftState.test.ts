import { describe, expect, it } from "vitest";

import { shiftFixture } from "@/tests/fixtures/driverRecords";
import { lastTripOfShift, shiftState } from "@/utils/drivers/shiftState";

const open = shiftFixture({ checkInAt: "2026-12-16T01:00:00Z", checkOutAt: null, status: "OPEN" });

describe("shiftState", () => {
  it("ca đã xong: làm đủ ca chuẩn là đủ công", () => {
    const now = new Date("2026-12-17T00:00:00Z");
    expect(shiftState(shiftFixture({ netWorkMinutes: 480 }), now)).toBe("full");
    expect(shiftState(shiftFixture({ netWorkMinutes: 300 }), now)).toBe("finished");
    expect(shiftState(shiftFixture({ status: "VOIDED" }), now)).toBe("voided");
  });

  it("ca đang mở quá 16 giờ là quên chấm giờ ra", () => {
    expect(shiftState(open, new Date("2026-12-16T17:00:00Z"))).toBe("working");
    expect(shiftState({ ...open, status: "ON_BREAK" }, new Date("2026-12-16T05:00:00Z"))).toBe("onBreak");
    expect(shiftState(open, new Date("2026-12-16T17:00:01Z"))).toBe("missingOut");
  });
});

describe("lastTripOfShift", () => {
  const checkIn = "2026-12-23T00:05:00Z";

  it("lấy chuyến kết thúc muộn nhất trong ca, bỏ qua chuyến trước ca và chuyến của ngày sau", () => {
    const trips = [
      { completedAt: "2026-12-22T09:00:00Z", number: 1 }, { completedAt: "2026-12-23T04:00:00Z", number: 2 },
      { completedAt: "2026-12-23T09:40:00Z", number: 3 }, { completedAt: "2026-12-24T09:00:00Z", number: 4 },
      { completedAt: null, number: 5 },
    ];
    expect(lastTripOfShift(trips, checkIn)?.number).toBe(3);
  });

  it("không có chuyến nào trong ca thì không gợi ý", () => {
    expect(lastTripOfShift([{ completedAt: null }], checkIn)).toBeUndefined();
  });
});
