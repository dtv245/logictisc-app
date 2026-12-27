/** Dữ liệu mẫu của chuyến xe, theo đúng hợp đồng API. */
import { at, failure, paged, uuid, type AppApi } from "./appApi";
import { orders } from "./ordersApi";

export const tripId = (number: number) => uuid(number);
const loadId = (number: number) => `00000000-0000-4000-8000-00000000${number}`;

export const trips = () => [
  { id: tripId(310), version: 3, number: 310, name: "Biên Hòa đi Mỹ Tho", status: "IN_PROGRESS", truckId: uuid(1), truckNumber: "51D-117.03", totalDistance: 63.4, plannedDistanceMiles: 63.4, actualDistanceMiles: 24.8, loadedMiles: 55.9, emptyMiles: 7.5, dispatchedAt: at(-3.2), createdAt: at(-20) },
  { id: tripId(311), version: 1, number: 311, name: "Cát Lái đi Vũng Tàu", status: "ACTIVE", truckId: uuid(2), truckNumber: "60C-305.77", totalDistance: 60.9, plannedDistanceMiles: 60.9, actualDistanceMiles: 48.5, loadedMiles: 55.3, emptyMiles: 5.6, dispatchedAt: at(-4.2), createdAt: at(-20) },
  { id: tripId(312), version: 1, number: 312, name: "Dĩ An đi Cần Thơ", status: "PLANNED", truckId: uuid(3), truckNumber: "51C-482.16", totalDistance: 118.7, plannedDistanceMiles: 118.7, actualDistanceMiles: null, loadedMiles: 111.2, emptyMiles: 7.5, createdAt: at(-2) },
  { id: tripId(308), version: 5, number: 308, name: "Dĩ An đi Vũng Tàu", status: "COMPLETED", truckId: uuid(2), truckNumber: "60C-305.77", totalDistance: 66.5, plannedDistanceMiles: 66.5, actualDistanceMiles: 67.7, loadedMiles: 57.8, emptyMiles: 8.7, dispatchedAt: at(-30), completedAt: at(-25), createdAt: at(-44) },
  { id: tripId(307), version: 2, number: 307, name: "Tân Phú đi Biên Hòa", status: "CANCELLED", truckId: uuid(4), truckNumber: "51D-064.92", totalDistance: 21.1, plannedDistanceMiles: 21.1, emptyMiles: 11.2, cancelledAt: at(-28), createdAt: at(-46) },
];

const place = {
  bienHoa: { addressLine1: "KCN Biên Hòa 2", addressCity: "Biên Hòa", addressState: "Đồng Nai", latitude: 10.93, longitude: 106.87 },
  myTho: { addressLine1: "Kho Mỹ Tho", addressCity: "Mỹ Tho", addressState: "Tiền Giang", latitude: 10.36, longitude: 106.36 },
  diAn: { addressLine1: "KCN Sóng Thần 1", addressCity: "Dĩ An", addressState: "Bình Dương", latitude: 10.895, longitude: 106.752 },
  canTho: { addressLine1: "Kho Cái Răng", addressCity: "Cái Răng", addressState: "Cần Thơ", latitude: 10.001, longitude: 105.785 },
};

export const stopsOf = (id: string) => {
  const stop = (n: number, type: string, status: string, where: object, extra: object) =>
    ({ id: `${id.slice(-3)}-s${n}`, tripId: id, order: n, type, status, ...where, ...extra });
  if (id === tripId(310)) {
    return [
      stop(1, "PICKUP", "DEPARTED", place.bienHoa, { loadId: loadId(1021), arrivedAt: at(-2.3), serviceStartedAt: at(-2.2), serviceCompletedAt: at(-1.6), departedAt: at(-1.4), appointmentStart: at(-2.4), appointmentEnd: at(-2) }),
      stop(2, "DELIVERY", "PENDING", place.myTho, { loadId: loadId(1021), appointmentStart: at(1), appointmentEnd: at(1.85) }),
    ];
  }
  if (id === tripId(312)) {
    return [
      stop(1, "PICKUP", "PENDING", place.diAn, { loadId: loadId(1024), appointmentStart: at(1), appointmentEnd: at(1.35) }),
      stop(2, "DELIVERY", "PENDING", place.canTho, { loadId: loadId(1024), appointmentStart: at(6), appointmentEnd: at(6.4) }),
    ];
  }
  return [];
};

export const drivers = [
  { id: uuid(51), userId: uuid(51), firstName: "Bảo", lastName: "Trần Quốc", fullName: "Trần Quốc Bảo", phone: "0903 555 218", phoneNumber: "0903 555 218", email: "bao@example.invalid", status: "ACTIVE" },
];

export const tripsApi = (rows = trips()): AppApi => ({
  "GET /api/trips": ({ query: { loadId: load, search, status, truckId } }) =>
    paged(rows.filter((trip) =>
      (!status || trip.status === status) && (!truckId || trip.truckId === truckId)
      && (!search || trip.name.toLowerCase().includes(search.toLowerCase()))
      && (!load || stopsOf(trip.id).some((stop) => (stop as { loadId?: string }).loadId === load)))),
  "GET /api/trips/:id": ({ params }) => rows.find((trip) => trip.id === params.id) ?? failure(404, "NOT_FOUND"),
  "GET /api/trips/:id/stops": ({ params }) => stopsOf(params.id),
  "GET /api/trips/:id/drivers": ({ params }) =>
    params.id === tripId(307) ? [] : [{ id: uuid(61), tripId: params.id, driverId: uuid(51), driverName: "Trần Quốc Bảo", assignmentType: "PRIMARY", isActive: true, assignedAt: at(-5) }],
  "GET /api/trips/:id/eta": ({ params }) => ({
    tripId: params.id, tripStatus: rows.find((trip) => trip.id === params.id)?.status, computedAt: at(0), serviceMinutesPerStop: 0,
    limitations: ["SERVICE_TIME_NOT_MODELLED"],
    stops: stopsOf(params.id).filter((stop) => stop.status !== "DEPARTED").map((stop) => ({
      stopId: stop.id, loadId: (stop as { loadId?: string }).loadId, type: stop.type, order: stop.order, status: stop.status, etaSource: "ROUTED",
      eta: params.id === tripId(310) ? at(1.85 + 35 / 60) : at(stop.order === 1 ? 0.8 : 5.9),
      lateMinutes: params.id === tripId(310) ? 35 : 0,
    })),
  }),
  "GET /api/trucks/:id": ({ params }) => ({
    id: params.id, number: "51D-117.03", licensePlate: "51D-117.03", status: "IN_USE", type: "BOX_TRUCK", make: "Hino", model: "500", vehicleCapacity: 5000,
    isHazmatPlacarded: false, adrEquipmentIsAdrCertified: false, currentLocationLatitude: 10.74, currentLocationLongitude: 106.61, version: 1,
  }),
  "GET /api/loads": paged(orders()),
  "GET /api/loads/:id": ({ params }) => orders().find((load) => load.id === params.id) ?? failure(404, "NOT_FOUND"),
  "GET /api/drivers": paged(drivers),
  "GET /api/drivers/expiring": paged([]),
  "GET /api/drivers/:id": ({ params }) => drivers.find((driver) => driver.id === params.id) ?? failure(404, "NOT_FOUND"),
});
