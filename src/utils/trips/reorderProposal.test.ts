import { describe, expect, it } from "vitest";

import type { RoutePreviewView } from "@/types/handoff.generated";
import type { StopEta } from "@/types/trips/tripPlanning.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { buildReorderProposal } from "@/utils/trips/reorderProposal";

const at = (minutes: number) => new Date(Date.UTC(2027, 0, 1, 6, minutes)).toISOString();
const stop = (id: string, status = "PENDING") => ({ id, order: 0, status, type: "DELIVERY" }) as TripStopExecution;
const eta = (stopId: string, minutes: number): StopEta => ({
  distanceMetersFromPrevious: 10_000, eta: at(minutes), etaSource: "ROUTED", order: 0, status: "PENDING", stopId, travelSecondsFromPrevious: 1_200, type: "DELIVERY",
});

const stops = [stop("a", "DEPARTED"), stop("b"), stop("c"), stop("d")];
const etas = [eta("b", 30), eta("c", 60), eta("d", 90)];
const preview = (order: string[], extra: Partial<RoutePreviewView> = {}): RoutePreviewView => ({
  feasible: true,
  limitations: ["CAPACITY_NOT_EVALUATED"],
  proposedOrder: order.map((stopId, index) => ({ eta: stopId === "a" ? undefined : at(20 * index), proposedSequence: index + 1, stopId })),
  totals: { distanceMeters: 25_000, travelSeconds: 3_000 },
  ...extra,
});

describe("buildReorderProposal", () => {
  it("so giờ đến điểm cuối, thời gian lái và quãng đường của hai thứ tự", () => {
    const proposal = buildReorderProposal(stops, etas, preview(["a", "d", "b", "c"]))!;
    expect(proposal.before).toEqual({ driveSeconds: 3_600, eta: at(90), meters: 30_000 });
    expect(proposal.after).toEqual({ driveSeconds: 3_000, eta: at(60), meters: 25_000 });
    expect(proposal.savedMinutes).toBe(30);
    expect(proposal.stops.map(({ id }) => id)).toEqual(["a", "d", "b", "c"]);
    expect([proposal.moved.from.id, proposal.moved.to.id]).toEqual(["d", "b"]);
    expect(proposal.limitations).toEqual(["CAPACITY_NOT_EVALUATED"]);
  });

  it("xếp theo `proposedSequence`, không theo thứ tự trong mảng", () => {
    const shuffled = preview(["a", "d", "b", "c"]);
    shuffled.proposedOrder!.reverse();
    expect(buildReorderProposal(stops, etas, shuffled)?.stops.map(({ id }) => id)).toEqual(["a", "d", "b", "c"]);
  });

  it.each([
    ["backend báo không chạy được", stops, preview(["a", "d", "b", "c"], { feasible: false })],
    ["chưa có kết quả", stops, undefined],
    ["thứ tự giống hệt hiện tại", stops, preview(["a", "b", "c", "d"])],
    ["điểm cuối sớm hơn chưa tới 5 phút", stops, preview(["a", "d", "b", "c"], {
      proposedOrder: preview(["a", "d", "b", "c"]).proposedOrder!.map((item) => ({ ...item, eta: at(86) })),
    })],
    ["chuyến đã thêm điểm sau lúc tính", [...stops, stop("e")], preview(["a", "d", "b", "c"])],
    ["xe vừa đến một điểm phải đổi chỗ", [stops[0], stop("b", "ARRIVED"), stops[2], stops[3]], preview(["a", "d", "b", "c"])],
  ])("không đề xuất khi %s", (_, current, result) => {
    expect(buildReorderProposal(current, etas, result)).toBeNull();
  });

  it("thiếu số liệu đoạn đường thì để trống, không ghi số 0", () => {
    const bare = etas.map(({ stopId, ...item }) => ({ ...item, distanceMetersFromPrevious: null, stopId, travelSecondsFromPrevious: null }));
    const proposal = buildReorderProposal(stops, bare, preview(["a", "d", "b", "c"], { totals: undefined }))!;
    expect(proposal.before).toMatchObject({ driveSeconds: null, meters: null });
    expect(proposal.after).toMatchObject({ driveSeconds: null, meters: null });
  });
});
