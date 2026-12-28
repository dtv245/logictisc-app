/** Dữ liệu mẫu của trang tài xế: chỉ sống trong kiểm thử, giữ trong bộ nhớ để bấm thử được. */
import type { DriverTripSource } from "@/hooks/driver-trip/driverTripSource";
import type { DriverIncidentProgress, DriverStop, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";
import { applyDriverAction } from "@/utils/driver-trip/driverTrip";

/** Giờ trong hôm nay, để dữ liệu mẫu không bao giờ cũ. */
const today = (hours: number, minutes: number) => new Date(new Date().setHours(hours, minutes, 0, 0)).toISOString();

const SONG_THAN_2: MapboxLngLat = [106.752, 10.893];
const CAI_BE: MapboxLngLat = [106.032, 10.337];
const CAI_RANG: MapboxLngLat = [105.773, 9.985];
const NINH_KIEU: MapboxLngLat = [105.787, 10.034];
const ROUTE: MapboxLngLat[] = [
  SONG_THAN_2, [106.7, 10.83], [106.62, 10.74], [106.53, 10.66], [106.41, 10.53], [106.33, 10.42], [106.19, 10.38], CAI_BE,
  [105.92, 10.28], [105.9, 10.2], [105.85, 10.1], [105.81, 10.04], CAI_RANG, NINH_KIEU,
];

const stop = (id: string, kind: DriverStop["kind"], place: string, rest: Partial<DriverStop>): DriverStop => ({
  address: null, area: null, contact: null, customer: null, dueAt: null, etaAt: null, id, isChanged: false, kind,
  loadNumber: null, note: null, packages: null, place, point: null, refusalReason: null, restMinutes: null, times: {}, weightKg: null,
  ...rest,
});

/** Đã xong ba điểm đầu, đang trên đường tới Kho Cái Răng. */
export const createDriverTrip = (stage: "new" | "on-the-way" = "new"): DriverTrip => {
  const done = (hours: number, minutes: number): DriverStop["times"] =>
    stage === "new" ? {} : { arrived: today(hours, minutes), departed: today(hours, minutes + 15) };
  return {
    acceptBefore: today(13, 15),
    acceptedAt: stage === "new" ? null : today(13, 5),
    advance: { amount: 1_500_000, currency: "VND" },
    destination: "Cần Thơ",
    dispatcher: { name: "chị Lan", phone: "0900 000 001" },
    distanceKm: 191,
    driverName: "anh An",
    finishAt: today(20, 15),
    incident: null,
    number: "CX-0312",
    origin: "Dĩ An",
    packages: 8,
    position: { label: "Cái Bè", point: CAI_BE },
    route: ROUTE,
    startsAt: today(14, 0),
    stops: [
      stop("s-1", "pickup", "Sóng Thần 2", {
        address: "KCN Sóng Thần 2, Dĩ An", customer: "An Khang", dueAt: today(14, 0), etaAt: today(14, 0), loadNumber: "DH-1025",
        packages: 3, point: SONG_THAN_2, times: done(13, 55), weightKg: 1200,
      }),
      stop("s-2", "pickup", "Sóng Thần 1", {
        address: "KCN Sóng Thần 1, Dĩ An", customer: "Minh Phát", dueAt: today(14, 30), etaAt: today(14, 30), loadNumber: "DH-1024",
        packages: 5, point: [106.74, 10.9], times: done(14, 25), weightKg: 4000,
      }),
      stop("s-3", "rest", "Cái Bè", { etaAt: today(17, 5), point: CAI_BE, restMinutes: 15, times: done(17, 5) }),
      stop("s-4", "delivery", "Kho Cái Răng", {
        address: "KCN Hưng Phú, phường Cái Răng, Cần Thơ", area: "Cái Răng", contact: { name: "anh Khoa", phone: "0900 000 002" },
        customer: "Minh Phát", dueAt: today(19, 30), etaAt: today(18, 50), loadNumber: "DH-1024",
        note: "Gọi kho trước 30 phút, vào cổng số 2", packages: 5, point: CAI_RANG, weightKg: 4000,
      }),
      stop("s-5", "delivery", "Kho Ninh Kiều", {
        address: "Đường 30 Tháng 4, Ninh Kiều, Cần Thơ", area: "Ninh Kiều", customer: "An Khang", dueAt: today(20, 30),
        etaAt: today(19, 45), loadNumber: "DH-1025", packages: 3, point: NINH_KIEU, weightKg: 1200,
      }),
    ],
    toNextStopKm: 12,
    truckPlate: "51C-482.16",
    waybillUrl: "https://app.example.invalid/waybills/CX-0312",
    weightKg: 5200,
  };
};

/** Văn phòng nhận báo cáo rồi xử lý từng bước. */
const handling = (sentAt: string): DriverIncidentProgress[] => {
  const after = (minutes: number) => new Date(Date.parse(sentAt) + minutes * 60_000).toISOString();
  return [
    { at: sentAt, detail: "Vị trí Cái Bè", state: "done", title: "anh An báo sự cố" },
    { at: after(1), detail: "Đang gọi cứu hộ", state: "done", title: "chị Lan đã nhận" },
    { at: after(6), detail: "Khoảng nửa giờ nữa tới nơi", state: "doing", title: "cứu hộ đang đến" },
    { at: null, detail: "Chị Lan sẽ báo Minh Phát", state: "todo", title: "Báo khách giờ giao mới" },
  ];
};

/** Mã `on-the-way` mở chuyến đang chạy, `expired` là link hết hạn, `broken` là máy chủ lỗi, còn lại là chuyến mới. */
export const createDriverTripSample = (): DriverTripSource => {
  const trips = new Map<string, DriverTrip>();
  const find = (token: string) => trips.get(token) ?? createDriverTrip(token === "on-the-way" ? token : "new");
  return {
    checkProof: async () => ({ hasSignature: true, isReadable: true }),
    load: async (token) => {
      if (token === "expired") throw Object.assign(new Error("Link đã hết hạn"), { statusCode: 404 });
      if (token === "broken") throw Object.assign(new Error("Máy chủ lỗi"), { statusCode: 500 });
      return find(token);
    },
    send: async (token, action) => {
      if (!navigator.onLine) throw new TypeError("Failed to fetch");
      const next = applyDriverAction(find(token), action);
      const incident = next.incident && { ...next.incident, progress: next.incident.progress ?? handling(next.incident.sentAt) };
      trips.set(token, { ...next, incident });
    },
  };
};
