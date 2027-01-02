/** Chuyến còn ba điểm chưa giao, backend tính thử thì đi Bến Lức trước Tân An nhanh hơn. */
import type { Page } from "@playwright/test";

import { at, failure, uuid, type AppApi } from "./appApi";
import { orders } from "./ordersApi";
import { tripId, trips, tripsApi } from "./tripsApi";

const MINUTE = 1 / 60;
const PLACES = {
  bienHoa: { addressLine1: "KCN Biên Hòa 2", addressCity: "Biên Hòa", latitude: 10.93, longitude: 106.87 },
  tanAn: { addressLine1: "Kho Tân An", addressCity: "Tân An", latitude: 10.535, longitude: 106.413 },
  benLuc: { addressLine1: "Kho Bến Lức", addressCity: "Bến Lức", latitude: 10.64, longitude: 106.48 },
  myTho: { addressLine1: "Kho Mỹ Tho", addressCity: "Mỹ Tho", latitude: 10.36, longitude: 106.36 },
};
type Place = keyof typeof PLACES;

/** Phút lái và mét đường từ điểm liền trước, theo từng thứ tự. */
const LEGS: Record<string, [place: Place, minutes: number, meters: number][]> = {
  before: [["tanAn", 52, 34_000], ["benLuc", 24, 15_500], ["myTho", 50, 38_000]],
  after: [["benLuc", 32, 19_000], ["tanAn", 24, 15_500], ["myTho", 34, 24_000]],
};
const APPOINTMENT: Record<Place, number> = { bienHoa: -2, tanAn: 110, benLuc: 120, myTho: 144 };
const SERVICE_MINUTES = 15;

const arrivals = (legs: (typeof LEGS)[string]) => {
  let clock = 0;
  return legs.map(([place, minutes, meters]) => {
    clock += minutes;
    const arrival = clock;
    clock += SERVICE_MINUTES;
    return { arrival, meters, minutes, place };
  });
};

export interface ReorderCalls {
  orders: { expectedVersion: number; stopIds: string[] }[];
  previews: Record<string, unknown>[];
}

interface ReorderOptions {
  /** Backend từ chối lệnh đổi với mã lỗi này. */
  refuse?: { code: string; status: number };
}

export const reorderApi = (calls: ReorderCalls = { orders: [], previews: [] }, { refuse }: ReorderOptions = {}): AppApi => {
  let order: Place[] = ["bienHoa", "tanAn", "benLuc", "myTho"];
  let version = 3;
  const isNew = () => order[1] === "benLuc";
  const rows = () => trips().map((trip) => (trip.id === tripId(310) ? { ...trip, version } : trip));
  const stops = () => order.map((place, index) => ({
    ...PLACES[place], id: place, tripId: tripId(310), loadId: orders()[0].id, order: index + 1,
    type: place === "bienHoa" ? "PICKUP" : "DELIVERY",
    ...(place === "bienHoa"
      ? { status: "DEPARTED", arrivedAt: at(-2.3), serviceStartedAt: at(-2.2), serviceCompletedAt: at(-1.6), departedAt: at(-1.4), appointmentEnd: at(-2) }
      : { status: "PENDING", appointmentEnd: at(APPOINTMENT[place] * MINUTE) }),
  }));
  const base = tripsApi(rows());
  const of = (key: string) => base[key] as (request: { params: Record<string, string> }) => unknown;

  return {
    ...base,
    "GET /api/trips": ({ query }) => (tripsApi(rows())["GET /api/trips"] as (request: unknown) => unknown)({ query }),
    "GET /api/trips/:id": ({ params }) => rows().find((trip) => trip.id === params.id) ?? failure(404, "NOT_FOUND"),
    "GET /api/trips/:id/stops": (request) =>
      request.params.id === tripId(310) ? stops() : of("GET /api/trips/:id/stops")(request),
    "GET /api/trips/:id/eta": (request) => request.params.id === tripId(310)
      ? {
          tripId: tripId(310), tripStatus: "IN_PROGRESS", computedAt: at(0), serviceMinutesPerStop: SERVICE_MINUTES, limitations: [],
          stops: arrivals(LEGS[isNew() ? "after" : "before"]).map(({ arrival, meters, minutes, place }, index) => ({
            stopId: place, type: "DELIVERY", order: index + 2, status: "PENDING", etaSource: "ROUTED", eta: at(arrival * MINUTE),
            travelSecondsFromPrevious: minutes * 60, distanceMetersFromPrevious: meters,
            lateMinutes: Math.max(0, arrival - APPOINTMENT[place]),
          })),
        }
      : of("GET /api/trips/:id/eta")(request),
    "POST /api/trips/:id/route-preview": ({ body }) => {
      calls.previews.push(body);
      const planned = arrivals(LEGS.after);
      return {
        tripId: tripId(310), tripVersion: version, tripStatus: "IN_PROGRESS", status: "FEASIBLE", feasible: true, violations: [],
        limitations: ["CAPACITY_NOT_EVALUATED"],
        proposedOrder: [
          { stopId: "bienHoa", locked: true, proposedSequence: 1 },
          ...planned.map(({ arrival, meters, minutes, place }, index) => ({
            stopId: place, locked: false, proposedSequence: index + 2, eta: at(arrival * MINUTE),
            travelSecondsFromPrevious: minutes * 60, distanceMetersFromPrevious: meters,
          })),
        ],
        totals: {
          distanceMeters: planned.reduce((sum, { meters }) => sum + meters, 0),
          travelSeconds: planned.reduce((sum, { minutes }) => sum + minutes * 60, 0),
        },
      };
    },
    "PUT /api/trips/:id/stops/order": ({ body }) => {
      const request = body as unknown as ReorderCalls["orders"][number];
      calls.orders.push(request);
      if (refuse) return failure(refuse.status, refuse.code);
      if (request.expectedVersion !== version) return failure(409, "VERSION_CONFLICT");
      order = request.stopIds as Place[];
      version += 1;
      return { tripId: tripId(310), tripVersion: version, stops: [] };
    },
  };
};

export const reorderTruck = uuid(1);

/** Chỗ xe 51D-117.03 đang chạy, để đường mẫu đi qua đúng xe. */
const TRUCK = [106.6188, 10.7239];

/** Đường bộ uốn nhẹ qua các điểm, để không gọi dịch vụ tính đường thật. Phải gọi trước `openApp`. */
export const fakeRoads = (page: Page) =>
  page.route(/\/route\/v1\//u, (route) => {
    const [first, ...rest] = decodeURIComponent(new URL(route.request().url()).pathname).split("/").pop()!
      .split(";").map((pair) => pair.split(",").map(Number));
    const points = first[0] === PLACES.bienHoa.longitude ? [first, TRUCK, ...rest] : [first, ...rest];
    const coordinates = points.slice(1).flatMap(([x, y], index) => {
      const [fromX, fromY] = points[index];
      return Array.from({ length: 24 }, (_, step) => {
        const part = step / 24;
        const bend = Math.sin(part * Math.PI) * 0.12;
        return [fromX + (x - fromX) * part + (y - fromY) * bend, fromY + (y - fromY) * part - (x - fromX) * bend];
      });
    });
    return route.fulfill({
      contentType: "application/json",
      json: { code: "Ok", routes: [{ distance: 107_000, duration: 9_000, geometry: { coordinates: [...coordinates, points[points.length - 1]], type: "LineString" } }] },
    });
  });
