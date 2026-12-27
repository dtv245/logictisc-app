import { describe, expect, it } from "vitest";

import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { describeTripSituation } from "@/utils/trips/tripSituation";

const stop = (id: string, order: number, status: string): TripStopExecution => ({
  id, tripId: "t1", order, type: "PICKUP", status,
});
const eta = (stopId: string, lateMinutes: number | null): StopEta => ({
  stopId, type: "PICKUP", order: 1, status: "PENDING", etaSource: "ROUTED", eta: "2026-12-24T08:35:00Z", lateMinutes,
});

describe("describeTripSituation", () => {
  it("điểm kế tiếp là điểm đầu tiên xe chưa rời", () => {
    const result = describeTripSituation(
      [stop("a", 1, "DEPARTED"), stop("b", 2, "ARRIVED"), stop("c", 3, "PENDING")],
      [eta("b", 35), eta("c", 50)],
    );
    expect(result).toMatchObject({ doneCount: 1, lateMinutes: 35, nextStop: { id: "b" }, nextEta: { stopId: "b" } });
  });

  it("đến sớm, đúng giờ hoặc chưa tính được thì không báo trễ", () => {
    const stops = [stop("a", 1, "PENDING")];
    expect(describeTripSituation(stops, [eta("a", 0)]).lateMinutes).toBeNull();
    expect(describeTripSituation(stops, [eta("a", -12)]).lateMinutes).toBeNull();
    expect(describeTripSituation(stops, [eta("a", null)]).lateMinutes).toBeNull();
    expect(describeTripSituation(stops)).toMatchObject({ lateMinutes: null, nextEta: undefined });
  });

  it("xe đã rời mọi điểm thì không còn điểm kế tiếp", () => {
    expect(describeTripSituation([stop("a", 1, "DEPARTED")])).toMatchObject({ doneCount: 1, nextStop: undefined });
  });
});
