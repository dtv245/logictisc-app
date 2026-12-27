import { describe, expect, it } from "vitest";

import type { Trip } from "@/types/trips/trip.types";
import { summarizeTruckTrips } from "@/utils/trucks/truckTrips";

const trip = (values: Partial<Trip>) => ({ id: "t", number: 1, status: "COMPLETED", ...values }) as Trip;
const NOW = new Date(2026, 11, 24, 12);
const on = (month: number, day: number) => new Date(2026, month, day, 9).toISOString();

describe("summarizeTruckTrips", () => {
  it("đếm chuyến và km của tháng này, bỏ chuyến đã hủy và tháng khác", () => {
    const { month } = summarizeTruckTrips([
      trip({ actualDistanceMiles: 100, dispatchedAt: on(11, 3) }),
      trip({ actualDistanceMiles: 50, dispatchedAt: on(11, 20) }),
      trip({ actualDistanceMiles: 900, dispatchedAt: on(10, 30) }),
      trip({ actualDistanceMiles: 900, dispatchedAt: on(11, 5), status: "CANCELLED" }),
      trip({ status: "PLANNED" }),
    ], NOW);

    expect(month.count).toBe(2);
    expect(Math.round(month.km)).toBe(241);
  });

  it("chuyến hiện tại là chuyến đang chạy, không phải chuyến còn lên kế hoạch", () => {
    const running = trip({ id: "b", status: "IN_PROGRESS" });
    expect(summarizeTruckTrips([trip({ id: "a", status: "PLANNED" }), running], NOW).current).toBe(running);
    expect(summarizeTruckTrips([trip({ id: "a", status: "PLANNED" })], NOW).current).toBeUndefined();
  });
});
