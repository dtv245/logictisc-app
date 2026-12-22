import { describe, expect, it } from "vitest";

import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import type { TruckResponse } from "@/types/trucks/truck.dto";
import {
  buildTrucksWithLoads,
  countFleetStatus,
  matchesFleetFilter,
  type TruckWithLoad,
} from "@/utils/tms-flow/fleetStatus";

const truck = (id: string, status: TruckResponse["status"], located = true) =>
  ({
    id,
    number: id.toUpperCase(),
    status,
    currentLocationLatitude: located ? 10.7 : null,
    currentLocationLongitude: located ? 106.6 : null,
  }) as unknown as TruckResponse;

const shipment = (id: string, truckId: string, risk: TmsShipmentView["risk"], status = "in_transit") =>
  ({ id, number: 1, assignedTruckId: truckId, risk, status }) as unknown as TmsShipmentView;

// t1 đang chạy + lô có rủi ro, t2 đang chạy không rủi ro, t3 sẵn sàng, t4 bảo trì, t5 không có tọa độ.
const items: TruckWithLoad[] = buildTrucksWithLoads(
  [truck("t1", "in_use"), truck("t2", "in_use"), truck("t3", "available"), truck("t4", "maintenance"), truck("t5", "in_use", false)],
  [shipment("s1", "t1", "delayed"), shipment("s2", "t2", "none"), shipment("s5", "t5", "at_risk")],
);
const idsFor = (filter: Parameters<typeof matchesFleetFilter>[1]) =>
  items.filter((item) => matchesFleetFilter(item, filter)).map(({ truck: t }) => t.id);

describe("fleetStatus", () => {
  it("'all' keeps every located truck", () => {
    expect(idsFor("all")).toEqual(["t1", "t2", "t3", "t4"]);
  });

  it("'moving' keeps trucks in use", () => {
    expect(idsFor("moving")).toEqual(["t1", "t2"]);
  });

  it("'risk' keeps trucks whose active load is at risk", () => {
    expect(idsFor("risk")).toEqual(["t1"]);
  });

  it("'available' keeps available trucks", () => {
    expect(idsFor("available")).toEqual(["t3"]);
  });

  it("countFleetStatus counts located trucks per status", () => {
    expect(countFleetStatus(items)).toEqual({ all: 4, moving: 2, risk: 1, available: 1 });
  });
});
