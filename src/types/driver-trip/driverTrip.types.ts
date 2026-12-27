/** Chuyến của tài xế, mở bằng link có mã riêng. Backend chưa có API nên đây là hình dạng đề xuất. */
import type { LoadExceptionType } from "@/types/loads/loadTracking.types";
import type { MapboxLngLat } from "@/types/tms-flow/mapbox.types";

/** Từng bước ở một điểm dừng, theo đúng thứ tự bấm. */
export type DriverStep = "arrived" | "started" | "counted" | "signed" | "departed";
export type DriverStopKind = "delivery" | "pickup" | "rest";

export interface DriverContact {
  /** Cách gọi văn phòng đã ghi sẵn, ví dụ "chị Lan". */
  name: string;
  phone: string;
}

export interface DriverStop {
  address: string | null;
  /** Tên ngắn của nơi đến, ví dụ "Cái Răng". */
  area: string | null;
  contact: DriverContact | null;
  customer: string | null;
  dueAt: string | null;
  etaAt: string | null;
  id: string;
  /** Văn phòng vừa đổi điểm này sau khi tài xế đã nhận chuyến. */
  isChanged: boolean;
  kind: DriverStopKind;
  loadNumber: string | null;
  note: string | null;
  packages: number | null;
  place: string;
  point: MapboxLngLat | null;
  /** Có giá trị khi người nhận không ký biên bản. */
  refusalReason: string | null;
  restMinutes: number | null;
  /** Giờ tài xế bấm từng bước. */
  times: Partial<Record<DriverStep, string>>;
  weightKg: number | null;
}

/** Sáu loại tài xế báo được, đều nằm trong loại sự cố của backend. */
export const DRIVER_INCIDENT_TYPES = [
  "BREAKDOWN", "ACCIDENT", "DELAY", "DAMAGE", "SHORTAGE", "REFUSED",
] as const satisfies readonly LoadExceptionType[];
export type DriverIncidentType = (typeof DRIVER_INCIDENT_TYPES)[number];

export interface DriverIncidentProgress {
  /** Để trống với việc chưa làm. */
  at: string | null;
  detail: string | null;
  state: "done" | "doing" | "todo";
  title: string;
}

export interface DriverIncident {
  description: string;
  /** Để trống khi báo cáo còn nằm trên điện thoại, chưa tới văn phòng. */
  progress: readonly DriverIncidentProgress[] | null;
  sentAt: string;
  type: DriverIncidentType;
}

export interface DriverTrip {
  /** Quá giờ này mà chưa nhận thì văn phòng được báo. */
  acceptBefore: string | null;
  acceptedAt: string | null;
  advance: { amount: number; currency: string } | null;
  destination: string;
  dispatcher: DriverContact | null;
  distanceKm: number | null;
  driverName: string;
  /** Giờ dự kiến xong điểm cuối, đã tính cả lúc dỡ hàng. */
  finishAt: string | null;
  /** Sự cố chưa xử lý xong. */
  incident: DriverIncident | null;
  number: string;
  origin: string;
  packages: number | null;
  /** Vị trí mới nhất văn phòng có. */
  position: { label: string | null; point: MapboxLngLat } | null;
  /** Đường đi của cả chuyến. */
  route: readonly MapboxLngLat[];
  startsAt: string;
  stops: readonly DriverStop[];
  /** Quãng đường còn lại tới điểm kế tiếp. */
  toNextStopKm: number | null;
  truckPlate: string;
  /** Giấy vận tải điện tử, trống khi văn phòng chưa phát hành. */
  waybillUrl: string | null;
  weightKg: number | null;
}

/** Kết quả máy đọc ảnh biên bản. */
export interface ProofCheck {
  hasSignature: boolean;
  isReadable: boolean;
}

/** Một việc tài xế bấm trên điện thoại. `at` là giờ bấm, không phải giờ gửi tới văn phòng. */
export type DriverAction =
  | { at: string; type: "accept" }
  | { at: string; position: MapboxLngLat | null; step: Exclude<DriverStep, "signed">; stopId: string; type: "step" }
  | {
      at: string;
      damaged: number;
      photos: readonly File[];
      position: MapboxLngLat | null;
      received: number;
      refusalReason: string | null;
      signerName: string | null;
      stopId: string;
      type: "proof";
    }
  | {
      at: string;
      canDrive: boolean;
      description: string;
      hasInjury: boolean;
      incidentType: DriverIncidentType;
      photos: readonly File[];
      position: MapboxLngLat | null;
      type: "incident";
    }
  | { at: string; type: "resume" };
