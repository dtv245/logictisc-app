import { describe, expect, it } from "vitest";

import type { TripStopExecution } from "@/types/trips/trips.types";
import { arrangeTripCargo } from "@/utils/trips/tripCargo";
import { nextStopAction, tripPhase } from "@/utils/trips/tripProgress";

const stop = (type: string, status: string, loadId = "a"): TripStopExecution => ({
  id: `${type}-${loadId}`, tripId: "t", loadId, order: 1, type, status,
});

describe("tripPhase", () => {
  const untouched = [stop("PICKUP", "PENDING"), stop("DELIVERY", "PENDING")];

  it("chưa ghi mốc nào thì theo trạng thái chuyến", () => {
    expect(tripPhase("PLANNED", untouched)).toBe("planned");
    expect(tripPhase("ACTIVE", untouched)).toBe("dispatched");
    expect(tripPhase("IN_PROGRESS", untouched)).toBe("pickup");
    expect(tripPhase("PLANNED", [])).toBe("planned");
  });

  it("đã ghi mốc thì theo điểm dừng, kể cả khi trạng thái chuyến vẫn là chờ phát lệnh", () => {
    expect(tripPhase("PLANNED", [stop("PICKUP", "ARRIVED"), stop("DELIVERY", "PENDING")])).toBe("pickup");
    expect(tripPhase("PLANNED", [stop("PICKUP", "DEPARTED"), stop("DELIVERY", "PENDING")])).toBe("delivery");
    expect(tripPhase("ACTIVE", [stop("PICKUP", "DEPARTED"), stop("DELIVERY", "DEPARTED")])).toBe("delivery");
  });

  it("chỉ trạng thái hoàn thành của backend mới là hoàn thành", () => {
    expect(tripPhase("COMPLETED", untouched)).toBe("completed");
  });
});

describe("nextStopAction", () => {
  it("đi đúng thứ tự bốn mốc của backend", () => {
    expect(["PENDING", "ARRIVED", "SERVICE_STARTED", "SERVICE_COMPLETED", "DEPARTED"].map((status) => nextStopAction({ status })))
      .toEqual(["arrive", "startService", "completeService", "depart", undefined]);
  });
});

describe("arrangeTripCargo", () => {
  it("đơn giao trước nằm cuối danh sách, tức là gần cửa xe; đơn chưa có khối lượng không vẽ", () => {
    const cargo = arrangeTripCargo(
      [
        { id: "first", number: 1, weightLbs: 1000 },
        { id: "last", number: 2, weightLbs: 2000 },
        { id: "empty", number: 3, weightLbs: null },
      ],
      [stop("PICKUP", "PENDING", "first"), stop("PICKUP", "PENDING", "last"), stop("DELIVERY", "PENDING", "first"), stop("DELIVERY", "PENDING", "last")],
    );
    expect(cargo.segments.map((segment) => segment.number)).toEqual(["2", "1"]);
    expect(Math.round(cargo.totalKg)).toBe(1361);
  });
});
