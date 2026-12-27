import { describe, expect, it } from "vitest";

import { shiftFixture } from "@/tests/fixtures/driverRecords";
import { shiftState } from "@/utils/drivers/shiftState";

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
