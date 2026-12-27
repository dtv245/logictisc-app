import { describe, expect, it } from "vitest";

import { tripFixture } from "@/tests/fixtures/driverRecords";
import { recentTrips, tripMinutes, tripsOfMonth } from "@/utils/drivers/driverTrips";

const trips = [
  tripFixture({ actualDistanceMiles: 62.1371, dispatchedAt: "2026-12-10T05:00:00Z", emptyMiles: 6.21371, id: "a" }),
  tripFixture({ dispatchedAt: "2026-12-12T05:00:00Z", id: "b", plannedDistanceMiles: 31.06855 }),
  tripFixture({ dispatchedAt: "2026-11-12T05:00:00Z", id: "c" }),
  tripFixture({ dispatchedAt: "2026-12-14T05:00:00Z", id: "huy", status: "CANCELLED" }),
  tripFixture({ dispatchedAt: null, id: "cho", status: "PLANNED" }),
];

describe("driverTrips", () => {
  it("chỉ lấy chuyến đã phát lệnh, chuyến mới nhất trước", () => {
    expect(recentTrips(trips).map(({ id }) => id)).toEqual(["b", "a", "c"]);
  });

  it("cộng km thật, chưa có thì km kế hoạch, chỉ trong tháng đang xem", () => {
    const { emptyKm, items, km } = tripsOfMonth(trips, new Date(2026, 11, 1));
    expect(items.map(({ id }) => id)).toEqual(["b", "a"]);
    expect(km).toBeCloseTo(150, 0);
    expect(emptyKm).toBeCloseTo(10, 0);
  });

  it("thời gian chạy chỉ có khi đã đủ hai mốc và không bị ngược", () => {
    expect(tripMinutes(tripFixture({ completedAt: "2026-12-10T10:30:00Z", dispatchedAt: "2026-12-10T05:00:00Z" }))).toBe(330);
    expect(tripMinutes(tripFixture({ completedAt: null, dispatchedAt: "2026-12-10T05:00:00Z" }))).toBeNull();
    expect(tripMinutes(tripFixture({ completedAt: "2026-12-10T04:00:00Z", dispatchedAt: "2026-12-10T05:00:00Z" }))).toBeNull();
  });
});
