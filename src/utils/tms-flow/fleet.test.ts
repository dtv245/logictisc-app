import { describe, expect, it } from "vitest";

import type { TripPlan } from "@/types/tms-flow/fleet.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import type { Trip } from "@/types/trips/trip.types";
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import {
  buildFleet,
  countFleet,
  filterFleet,
  loadIdsOnBoard,
  locatedStops,
  parseFleetFilter,
  splitFleetRoute,
} from "@/utils/tms-flow/fleet";

const truck = (id: string, status = "AVAILABLE", extra: Partial<TruckResponse> = {}) =>
  ({
    id, number: id, licensePlate: `51C-${id}`, status, type: "BOX_TRUCK", currentLocationLatitude: 10.7, currentLocationLongitude: 106.7, ...extra,
  }) as TruckResponse;
const trip = (id: string, truckId: string, status = "IN_PROGRESS") => ({ id, truckId, status, number: 310, name: "Tuyến Mỹ Tho" }) as unknown as Trip;
const stop = (id: string, status: string, extra: Partial<TripStopExecution> = {}) =>
  ({ id, status, order: 1, type: "PICKUP", ...extra }) as TripStopExecution;
const plan = (stops: TripStopExecution[], etas: object[] = []): TripPlan => ({ etas: etas as StopEta[], stops });

const running = [stop("a", "DEPARTED"), stop("b", "PENDING", { type: "DELIVERY" })];
const plates = (vehicles: { plate: string }[]) => vehicles.map(({ plate }) => plate);

describe("buildFleet", () => {
  it("xếp xe trễ, xe chạy, xe trống, xe ngừng, rồi xe chưa có vị trí", () => {
    const fleet = buildFleet(
      [
        truck("6", "AVAILABLE", { currentLocationLatitude: null as never }),
        truck("5", "OUT_OF_SERVICE"),
        truck("4", "MAINTENANCE"),
        truck("3"),
        truck("2", "IN_USE"),
        truck("1", "IN_USE"),
      ],
      [trip("t1", "1"), trip("t2", "2", "ACTIVE")],
      { t1: plan(running, [{ stopId: "b", lateMinutes: 35 }]), t2: plan(running, [{ stopId: "b", lateMinutes: 0 }]) },
    );

    expect(plates(fleet)).toEqual(["51C-1", "51C-2", "51C-3", "51C-4", "51C-5", "51C-6"]);
    expect(fleet.map(({ state }) => state)).toEqual(["late", "running", "available", "maintenance", "stopped", "available"]);
    expect(fleet[0].situation.lateMinutes).toBe(35);
    expect(fleet[5].position).toBeNull();
    expect(countFleet(fleet)).toEqual({ all: 6, free: 2, running: 2, stopped: 2 });
  });

  it("xe có hai chuyến mở thì lấy chuyến đang chạy, dù danh sách xếp thứ tự nào", () => {
    const moving = trip("moving", "1");
    const next = trip("next", "1", "ACTIVE");
    for (const trips of [[moving, next], [next, moving]]) {
      expect(buildFleet([truck("1", "IN_USE")], trips, {})[0].trip?.id).toBe("moving");
    }
  });

  it("có chuyến thì tính là đang chạy, kể cả khi trạng thái xe chưa kịp đổi", () => {
    expect(buildFleet([truck("1")], [trip("t1", "1")], {})[0]).toMatchObject({ group: "running", state: "running", stops: [] });
  });

  it("xe chưa có biển số thì ghi số hiệu", () => {
    expect(buildFleet([truck("X9", "AVAILABLE", { licensePlate: " " })], [], {})[0].plate).toBe("X9");
  });
});

describe("lọc xe", () => {
  const fleet = buildFleet(
    [truck("1", "IN_USE", { mainDriverName: "Đỗ Mạnh Hùng" }), truck("2"), truck("3", "MAINTENANCE")],
    [trip("t1", "1")],
    {},
  );

  it("đọc được giá trị lọc của địa chỉ cũ", () => {
    expect(["running", "moving", "risk", "free", "available", "stopped", "all", "lạ", null].map(parseFleetFilter))
      .toEqual(["running", "running", "running", "free", "free", "stopped", "all", "all", "all"]);
  });

  it("tìm theo tài xế không cần dấu, theo biển số và số chuyến, kèm nhóm đang chọn", () => {
    expect(plates(filterFleet(fleet, "all", " do manh "))).toEqual(["51C-1"]);
    expect(plates(filterFleet(fleet, "all", "51c-2"))).toEqual(["51C-2"]);
    expect(plates(filterFleet(fleet, "all", "310"))).toEqual(["51C-1"]);
    expect(plates(filterFleet(fleet, "stopped", ""))).toEqual(["51C-3"]);
    expect(filterFleet(fleet, "free", "do manh")).toEqual([]);
  });
});

describe("splitFleetRoute", () => {
  const stops = [
    stop("a", "DEPARTED", { latitude: 10, longitude: 106 }),
    stop("b", "PENDING", { latitude: 10, longitude: 107 }),
  ];
  const road: MapboxLngLat[] = [[106, 10], [106.25, 10], [106.5, 10], [106.75, 10], [107, 10]];
  const path = { coordinates: road, km: 200 };
  const vehicle = (overrides: Partial<Parameters<typeof splitFleetRoute>[0]> = {}) => ({
    position: [106.5, 10.01] as MapboxLngLat,
    situation: { doneCount: 1, lateMinutes: null, nextStop: stops[1] },
    stops,
    ...overrides,
  });

  it("chia đường tại chỗ xe đang đứng và tính số km còn lại theo đường bộ", () => {
    const route = splitFleetRoute(vehicle(), path);
    expect(route?.done).toEqual([[106, 10], [106.25, 10], [106.5, 10], [106.5, 10.01]]);
    expect(route?.remaining).toEqual([[106.5, 10.01], [106.75, 10], [107, 10]]);
    expect(route?.remainingKm).toBeCloseTo(99, -1);
    expect(route).toMatchObject({ isReference: false, totalKm: 200 });
  });

  it("chưa rời điểm đầu thì cả tuyến còn ở phía trước, xong hết thì còn 0 km", () => {
    expect(splitFleetRoute(vehicle({ situation: { doneCount: 0, lateMinutes: null, nextStop: stops[0] } }), path))
      .toMatchObject({ done: [], remaining: road, remainingKm: 200 });
    expect(splitFleetRoute(vehicle({ situation: { doneCount: 2, lateMinutes: null } }), path))
      .toMatchObject({ done: road, remaining: [], remainingKm: 0 });
  });

  it("xe ở xa đường đi, hoặc chưa có vị trí, thì không đoán số km còn lại", () => {
    for (const position of [[108.2, 16] as MapboxLngLat, null]) {
      expect(splitFleetRoute(vehicle({ position }), path)).toMatchObject({ done: [], remainingKm: null, totalKm: 200 });
    }
  });

  it("chưa lấy được đường bộ thì nối thẳng các điểm dừng và không ghi km", () => {
    expect(splitFleetRoute(vehicle(), null)).toEqual({
      done: [], isReference: true, remaining: [[106, 10], [107, 10]], remainingKm: null, totalKm: null,
    });
  });

  it("chưa đủ hai điểm có tọa độ thì không có tuyến", () => {
    expect(splitFleetRoute(vehicle({ stops: stops.slice(0, 1) }), null)).toBeNull();
    expect(locatedStops([stop("c", "PENDING")])).toEqual([]);
  });
});

describe("loadIdsOnBoard", () => {
  it("đã rời điểm lấy mà chưa rời điểm giao thì hàng còn trên xe", () => {
    const stops = [
      stop("1", "DEPARTED", { loadId: "l1" }),
      stop("2", "DEPARTED", { loadId: "l2" }),
      stop("3", "DEPARTED", { loadId: "l1", type: "DELIVERY" }),
      stop("4", "ARRIVED", { loadId: "l2", type: "DELIVERY" }),
      stop("5", "PENDING", { loadId: "l3" }),
    ];
    expect([...loadIdsOnBoard(stops)]).toEqual(["l2"]);
  });
});
