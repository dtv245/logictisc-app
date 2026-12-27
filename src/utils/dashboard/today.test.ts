import { describe, expect, it } from "vitest";

import type { DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import type { Load } from "@/types/loads/load.types";
import type { FleetVehicle, TripPlan } from "@/types/tms-flow/fleet.types";
import type { TmsAiSuggestion, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { Trip } from "@/types/trips/trip.types";
import { buildTruckSchedule, driversOfToday, hasCheckedIn, openIncidents, tripsOfToday } from "@/utils/dashboard/today";

const at = (hour: number, day = 24) => new Date(2026, 11, day, hour).toISOString();
const NOW = new Date(2026, 11, 24, 13).getTime();

const trip = (id: string, status: string, extra: object = {}) =>
  ({ createdAt: at(8, 20), id, number: Number(id), status, truckId: `x${id}`, ...extra }) as unknown as Trip;
const plan = (stops: object[], etas: object[] = []) =>
  ({ etas, stops: stops.map((stop, index) => ({ id: `s${index}`, status: "PENDING", ...stop })) }) as unknown as TripPlan;
const vehicle = (id: string, extra: object = {}) =>
  ({ group: "free", plate: `51C-${id}`, state: "free", stops: [], truck: { id: `x${id}` }, ...extra }) as unknown as FleetVehicle;
const load = (id: string, extra: object = {}) => ({ id, number: Number(id), ...extra }) as unknown as Load;

const ids = (items: { trip: Trip }[]) => items.map(({ trip: { id } }) => id);

describe("tripsOfToday", () => {
  it("lấy chuyến đang mở và chuyến chờ phát lệnh có giờ lấy từ hôm nay trở về trước", () => {
    const planned = [trip("3", "PLANNED"), trip("4", "PLANNED"), trip("5", "PLANNED")];
    const plans = {
      3: plan([{ appointmentStart: at(15) }]),
      4: plan([{ appointmentStart: at(8, 25) }]),
      5: plan([{ appointmentEnd: at(9, 23) }]),
    };
    expect(ids(tripsOfToday([trip("1", "IN_PROGRESS")], planned, plans, NOW))).toEqual(["1", "3", "5"]);
  });

  it("chuyến chờ phát lệnh chưa có giờ nào chỉ tính trong ngày tạo", () => {
    const planned = [trip("3", "PLANNED"), trip("4", "PLANNED", { createdAt: at(9) })];
    expect(ids(tripsOfToday([], planned, {}, NOW))).toEqual(["4"]);
  });

  it("chuyến trễ đứng đầu, chuyến chờ phát lệnh đứng cuối", () => {
    const plans = { 2: plan([{}, {}], [{ eta: at(16), lateMinutes: 35, stopId: "s0" }]), 3: plan([{ appointmentStart: at(15) }]) };
    const items = tripsOfToday([trip("1", "ACTIVE"), trip("2", "IN_PROGRESS"), trip("4", "IN_PROGRESS")], [trip("3", "PLANNED")], plans, NOW);
    expect(ids(items)).toEqual(["2", "4", "1", "3"]);
    expect(items[0].situation.lateMinutes).toBe(35);
  });
});

describe("buildTruckSchedule", () => {
  const schedule = (trips: Trip[], plans: Record<string, TripPlan>, extra: { completed?: Trip[]; suggestions?: object[]; waiting?: Load[] } = {}) =>
    buildTruckSchedule(
      [vehicle("9"), vehicle("1"), vehicle("2")],
      tripsOfToday(trips, [], plans, NOW),
      extra.completed ?? [],
      (extra.suggestions ?? []) as TmsAiSuggestion[],
      extra.waiting ?? [],
      NOW,
    );

  it("vẽ chuyến từ lúc tới điểm đầu tới giờ dự kiến ở điểm cuối, xe có việc đứng trước", () => {
    const { from, lanes, to } = schedule([trip("1", "IN_PROGRESS")], {
      1: plan([{ arrivedAt: at(10), status: "DEPARTED" }, {}], [{ eta: at(16), stopId: "s1" }]),
    });
    expect([from, to]).toEqual([8, 22]);
    expect(lanes.map(({ vehicle: { plate } }) => plate)).toEqual(["51C-1", "51C-9", "51C-2"]);
    expect(lanes[0].bars).toMatchObject([{ end: 16, kind: "running", start: 10 }]);
  });

  it("nới khung giờ cho chuyến chạy đêm và cắt phần ngoài hôm nay", () => {
    const { from, lanes, to } = schedule([trip("1", "IN_PROGRESS"), trip("2", "IN_PROGRESS")], {
      1: plan([{ arrivedAt: at(20, 23) }, {}], [{ eta: at(9), stopId: "s1" }]),
      2: plan([{ arrivedAt: at(21) }, {}], [{ eta: at(3, 25), stopId: "s1" }]),
    });
    expect([from, to]).toEqual([0, 24]);
    expect(lanes[0].bars[0]).toMatchObject({ end: 9, start: 0 });
    expect(lanes[1].bars[0]).toMatchObject({ end: 24, start: 21 });
  });

  it("chuyến chưa có giờ nào thì báo ra chứ không đoán chỗ đặt thanh", () => {
    const [, lane] = schedule([trip("1", "ACTIVE")], {}).lanes;
    expect(lane).toMatchObject({ bars: [], hasUntimedTrip: true });
  });

  it("kèm chuyến đã xong trong hôm nay và xe được đề xuất hạng cao nhất", () => {
    const { lanes } = schedule([], {}, {
      completed: [
        trip("1", "COMPLETED", { completedAt: at(11), dispatchedAt: at(9) }),
        trip("2", "COMPLETED", { completedAt: at(11, 23), dispatchedAt: at(9, 23) }),
      ],
      suggestions: [
        { decisionId: "d2", loadId: "24", rank: 2, truckId: "x9" },
        { decisionId: "d1", loadId: "24", rank: 1, truckId: "x2" },
        { decisionId: "d3", loadId: "99", rank: 1, truckId: "x9" },
      ],
      waiting: [load("24", { requestedDeliveryDate: at(18), requestedPickupDate: at(14) })],
    });
    expect(lanes.map(({ bars, vehicle: { plate } }) => [plate, bars.map(({ kind }) => kind)])).toEqual([
      ["51C-1", ["done"]], ["51C-2", ["suggested"]], ["51C-9", []],
    ]);
  });
});

describe("openIncidents", () => {
  it("chỉ lấy sự cố đang mở, mới nhất trước", () => {
    const reason = (code: string, exceptionId: string, hour: number) => ({ code, detectedAt: at(hour), exceptionId, exceptionType: "DAMAGE" });
    const shipments = [
      { raw: load("21"), riskReasons: [reason("OPEN_EXCEPTION", "e1", 9), reason("DELIVERY_OVERDUE", "e0", 12)] },
      { raw: load("22"), riskReasons: [reason("OPEN_EXCEPTION", "e2", 11)] },
      { raw: load("23") },
    ] as unknown as TmsShipmentView[];
    expect(openIncidents(shipments).map(({ id, load: { number } }) => [id, number])).toEqual([["e2", 22], ["e1", 21]]);
  });
});

describe("driversOfToday", () => {
  const row = (driverId: string, extra: object = {}) =>
    ({ activeShiftStatus: null, completedShifts: 0, driverId, totalShifts: 0, ...extra }) as DriverAttendanceOverviewRowView;

  it("người đang chạy đứng đầu, người chưa vào ca đứng cuối", () => {
    const drivers = driversOfToday(
      [
        row("vang"),
        row("xong", { completedShifts: 1, totalShifts: 1 }),
        row("nghi", { activeShiftStatus: "ON_BREAK", totalShifts: 1 }),
        row("ca", { activeShiftStatus: "OPEN", totalShifts: 1 }),
        row("chay"),
      ],
      [vehicle("1", { trip: trip("1", "IN_PROGRESS"), truck: { id: "x1", mainDriverId: "chay" } }), vehicle("2", { truck: { id: "x2", mainDriverId: "ca" } })],
    );
    expect(drivers.map(({ row: { driverId }, state }) => [driverId, state])).toEqual([
      ["chay", "onTrip"], ["ca", "inShift"], ["nghi", "onBreak"], ["xong", "finished"], ["vang", "absent"],
    ]);
    // Đang chạy mà quên chấm công thì vẫn là chưa vào ca.
    expect(drivers.filter(hasCheckedIn)).toHaveLength(3);
  });
});
