import { describe, expect, it } from "vitest";

import type { Load } from "@/types/loads/load.types";
import { loadAlert, loadNextStep, shortDuration } from "@/utils/loads/loadListRow";

const NOW = Date.parse("2026-12-24T06:00:00Z");
const load = (fields: Partial<Load>): Load => ({
  id: "1", number: 1024, name: "Đơn", status: "OPEN", type: "LTL", source: "MANUAL",
  customerId: "c1", distance: 100, isHazmat: false, isInProximity: false, ...fields,
});

describe("loadAlert", () => {
  it.each<[string, Partial<Load>, boolean, ReturnType<typeof loadAlert>]>([
    ["quá giờ lấy mà chưa lấy hàng", { requestedPickupDate: "2026-12-24T05:25:00Z" }, false, { kind: "pickupLate", minutes: 35 }],
    ["đã lấy hàng, quá giờ giao", { status: "IN_TRANSIT", pickedUpAt: "2026-12-24T01:00:00Z", requestedPickupDate: "2026-12-24T01:00:00Z", requestedDeliveryDate: "2026-12-24T04:00:00Z" }, false, { kind: "deliveryLate", minutes: 120 }],
    ["thiếu thông tin và chưa có xe", { status: "DRAFT", requestedPickupDate: "2026-12-24T07:00:00Z" }, true, { kind: "missingInfo" }],
    ["trễ thì báo trễ trước, dù còn thiếu thông tin", { requestedPickupDate: "2026-12-24T05:59:00Z" }, true, { kind: "pickupLate", minutes: 1 }],
    ["chưa có xe, sắp tới giờ lấy", { requestedPickupDate: "2026-12-24T07:20:00Z" }, false, { kind: "pickupSoon", minutes: 80 }],
    ["chưa có xe nhưng còn lâu mới lấy", { requestedPickupDate: "2026-12-25T07:20:00Z" }, false, null],
    ["đã có xe thì không đếm ngược", { status: "ASSIGNED", requestedPickupDate: "2026-12-24T07:20:00Z" }, true, null],
    ["chưa hẹn giờ lấy", {}, false, null],
    ["đã giao thì hết cảnh báo", { status: "DELIVERED", requestedDeliveryDate: "2026-12-23T04:00:00Z" }, true, null],
    ["đã hủy thì hết cảnh báo", { status: "CANCELLED", requestedPickupDate: "2026-12-23T04:00:00Z" }, true, null],
  ])("%s", (_name, fields, hasBlockingGaps, expected) => {
    expect(loadAlert(load(fields), hasBlockingGaps, NOW)).toEqual(expected);
  });
});

describe("loadNextStep", () => {
  it.each<[string, Partial<Load>, boolean, ReturnType<typeof loadNextStep>]>([
    ["đủ thông tin, chờ xe", { status: "OPEN" }, false, "dispatch"],
    ["chờ xe nhưng thiếu thông tin", { status: "draft" }, true, "complete"],
    ["đã có xe dù backend chưa đổi trạng thái", { assignedTruckId: "t1" }, true, "track"],
    ["đang trên đường", { status: "in_transit" }, false, "track"],
    ["đã giao", { status: "DELIVERED" }, true, "invoice"],
    ["đã hủy", { status: "CANCELLED", assignedTruckId: "t1" }, false, null],
  ])("%s", (_name, fields, hasBlockingGaps, expected) => {
    expect(loadNextStep(load(fields), hasBlockingGaps)).toBe(expected);
  });
});

describe("shortDuration", () => {
  it.each([
    [0, { key: "minutes", values: { minutes: 0 } }],
    [50, { key: "minutes", values: { minutes: 50 } }],
    [60, { key: "hours", values: { hours: 1 } }],
    [80, { key: "hoursMinutes", values: { hours: 1, minutes: 20 } }],
    [3 * 1440 + 90, { key: "days", values: { days: 3 } }],
  ])("%i phút", (minutes, expected) => {
    expect(shortDuration(minutes)).toEqual(expected);
  });
});
