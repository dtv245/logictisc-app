import { describe, expect, it } from "vitest";

import type { DriverAttendanceOverviewRowView } from "@/types/drivers/driver-attendance.types";
import type { DriverExpiringItemView } from "@/types/drivers/driver-profile.types";
import type { Load } from "@/types/loads/load.types";
import type { FleetVehicle } from "@/types/tms-flow/fleet.types";
import type { TmsAiSuggestion } from "@/types/tms-flow/tmsFlow.types";
import { buildTasks, urgentWaitingLoads } from "@/utils/dashboard/tasks";

const NOW = Date.parse("2026-12-24T06:00:00Z");
const at = (hours: number) => new Date(NOW + hours * 3_600_000).toISOString();
const load = (id: string, extra: object = {}) =>
  ({ id, number: Number(id), requestedPickupDate: at(24), status: "OPEN", weightLbs: 100, ...extra }) as unknown as Load;
const suggestion = (loadId: string, rank = 1) => ({ decisionId: `d${loadId}${rank}`, loadId, rank }) as TmsAiSuggestion;

const tasks = (sources: Partial<Parameters<typeof buildTasks>[0]>) =>
  buildTasks({ attendance: [], expiring: [], now: NOW, risky: [], suggestions: [], vehicles: [], waiting: [], ...sources });

describe("urgentWaitingLoads", () => {
  it("lấy đơn quá giờ hoặc còn dưới 4 giờ, gần nhất trước, bỏ đơn thiếu trọng lượng và đơn chưa có giờ", () => {
    const waiting = [
      load("1", { requestedPickupDate: at(3) }), load("2", { requestedPickupDate: at(-0.5) }), load("3", { requestedPickupDate: at(5) }),
      load("4", { requestedPickupDate: at(1), weightLbs: null }), load("5", { requestedPickupDate: null }),
    ];
    expect(urgentWaitingLoads(waiting, NOW).map(({ load: { id }, minutes }) => [id, minutes])).toEqual([["2", -30], ["1", 180]]);
  });
});

describe("buildTasks", () => {
  it("không có gì gấp thì danh sách trống", () => {
    expect(tasks({ waiting: [load("1")] })).toEqual([]);
  });

  it("gộp các đơn sắp tới giờ lấy thành một việc và cho biết đã có đề xuất chưa", () => {
    const waiting = [load("24", { requestedPickupDate: at(1.35) }), load("25", { requestedPickupDate: at(0.8) })];
    expect(tasks({ suggestions: [suggestion("24")], waiting })).toMatchObject([
      { hasSuggestion: true, kind: "waitingLoads", loads: [{ id: "25" }, { id: "24" }], minutesToPickup: 48, tone: "urgent" },
    ]);
    expect(tasks({ waiting: [load("24", { requestedPickupDate: at(-1) })] })).toMatchObject([{ hasSuggestion: false, tone: "error" }]);
  });

  it("đơn đi trên chuyến trễ và đơn chờ xe không bị nhắc thêm một dòng quá giờ", () => {
    const late = { state: "late", stops: [{ loadId: "21" }], trip: { id: "t1" }, truck: { id: "x1" } } as unknown as FleetVehicle;
    const overdue = { requestedDeliveryDate: at(-1), status: "IN_TRANSIT" };
    const risky = [load("21", overdue), load("22", overdue), load("24", { requestedPickupDate: at(-1) })];
    const list = tasks({ risky, vehicles: [late], waiting: [load("24", { requestedPickupDate: at(-1) })] });
    expect(list.map(({ key }) => key)).toEqual(["late-x1", "waiting", "overdue-22"]);
    expect(list[2]).toMatchObject({ minutes: 60, overdue: "delivery" });
  });

  it("mỗi đơn chưa gấp chỉ có một dòng đề xuất, lấy đề xuất hạng cao nhất", () => {
    const list = tasks({ suggestions: [suggestion("24", 2), suggestion("24", 1), suggestion("99")], waiting: [load("24")] });
    expect(list).toMatchObject([{ kind: "suggestion", suggestion: { rank: 1 }, tone: "processing" }]);
  });

  it("nhắc giấy tờ còn dưới 7 ngày và ca mở quá 16 giờ, việc gấp đứng trước", () => {
    const paper = (itemId: string, daysUntilExpiry: number) => ({ daysUntilExpiry, itemId, type: "LICENSE" }) as DriverExpiringItemView;
    const shift = (driverId: string, hours: number) =>
      ({ activeShiftCheckInAt: at(-hours), driverId }) as DriverAttendanceOverviewRowView;
    const list = tasks({
      attendance: [shift("quen", 17), shift("dang-lam", 6)],
      expiring: [paper("xa", 12), paper("gan", 5), paper("hom-nay", 0)],
      waiting: [load("26", { weightLbs: null })],
    });
    expect(list.map(({ key, tone }) => [key, tone])).toEqual([
      ["expiring-gan-LICENSE", "urgent"], ["expiring-hom-nay-LICENSE", "urgent"], ["weight-26", "warning"], ["shift-quen", "warning"],
    ]);
  });
});
