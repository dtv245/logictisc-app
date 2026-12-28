/** Gom các dòng quyết toán của backend thành từng chuyến và các khoản ngoài chuyến. */
import type { DriverSettlementView, SettlementLineView, SettlementStatus, SettlementType } from "@/types/settlements/settlement.dto";

/** Các cách trả công tính trên từng chuyến; phụ phí cộng thêm vào chuyến của nó. */
const TRIP_PAY_TYPES = ["MILEAGE", "LOAD", "REVENUE_PERCENT"];

export interface SettlementTripRow {
  /** Phân công tài xế mà backend dùng để tính, chỉ có khi trả theo km hoặc theo đơn. */
  assignmentId?: string;
  extraPay: number;
  loadIds: string[];
  /** Số dặm được tính tiền; `null` khi không trả theo km. */
  paidMiles: number | null;
  pay: number;
  payLines: SettlementLineView[];
  total: number;
  tripId: string;
}

/** Cộng số tiền mà không để lại phần lẻ của số thực. */
export const sumAmounts = (values: readonly (number | string)[]): number =>
  Math.round(values.reduce<number>((sum, value) => sum + Number(value), 0) * 1e4) / 1e4;

const isTripPay = ({ lineClass, lineType, tripId }: SettlementLineView): boolean =>
  lineClass === "EARNING" && Boolean(tripId) && (TRIP_PAY_TYPES.includes(lineType) || lineType === "ACCESSORIAL");

/** Bản điều chỉnh và bản đảo chỉ có các khoản lẻ, không tính công theo chuyến. */
export const splitSettlementLines = ({ lines = [], settlementType }: DriverSettlementView) => {
  const isTripLine = (line: SettlementLineView) => settlementType === "ORIGINAL" && isTripPay(line);
  const byTrip = new Map<string, SettlementLineView[]>();
  for (const line of lines.filter(isTripLine)) {
    const tripId = line.tripId ?? "";
    byTrip.set(tripId, [...(byTrip.get(tripId) ?? []), line]);
  }

  const trips = [...byTrip].map(([tripId, tripLines]): SettlementTripRow => {
    const payLines = tripLines.filter(({ lineType }) => lineType !== "ACCESSORIAL");
    const mileage = payLines.filter(({ lineType }) => lineType === "MILEAGE");
    return {
      assignmentId: payLines.find(({ lineType }) => lineType !== "REVENUE_PERCENT")?.sourceId ?? undefined,
      extraPay: sumAmounts(tripLines.filter(({ lineType }) => lineType === "ACCESSORIAL").map(({ amount }) => amount)),
      loadIds: [...new Set(tripLines.flatMap(({ loadId }) => (loadId ? [loadId] : [])))],
      paidMiles: mileage.length > 0 ? sumAmounts(mileage.map(({ quantity }) => quantity)) : null,
      pay: sumAmounts(payLines.map(({ amount }) => amount)),
      payLines,
      total: sumAmounts(tripLines.map(({ amount }) => amount)),
      tripId,
    };
  });
  return { others: lines.filter((line) => !isTripLine(line)), trips };
};

/** Ghi chú của khoản chi và của bản điều chỉnh; dòng công do app tính chỉ có câu mô tả máy viết. */
export const settlementLineNote = (
  { description, lineClass, lineType }: SettlementLineView,
  settlementType: SettlementType,
): string | undefined =>
  (settlementType === "ORIGINAL" && lineClass === "EARNING") || description?.toUpperCase() === lineType ? undefined : description;

/** Đơn giá một dặm khi mọi chuyến đều trả theo km cùng một giá. */
export const sharedMileRate = (trips: readonly SettlementTripRow[]): number | null => {
  const lines = trips.flatMap(({ payLines }) => payLines);
  const [first] = lines;
  if (!first || lines.some(({ lineType, rate }) => lineType !== "MILEAGE" || Number(rate) !== Number(first.rate))) return null;
  return Number(first.rate);
};

/** Từ mức này trở lên phải có người xem lại số km trước khi gửi duyệt. */
export const KM_GAP_LIMIT = 0.1;

export interface KmGap {
  actualMiles: number;
  /** Phần lệch so với kế hoạch: dương là chạy nhiều hơn. */
  share: number;
  plannedMiles: number;
}

/** Chuyến chạy lệch kế hoạch tới mức phải kiểm tra; thiếu một trong hai số thì chưa kết luận được. */
export const kmGap = (plannedMiles?: number | null, actualMiles?: number | null): KmGap | null => {
  if (!plannedMiles || plannedMiles <= 0 || actualMiles === null || actualMiles === undefined) return null;
  const share = (actualMiles - plannedMiles) / plannedMiles;
  // Bỏ sai số của số thực, để đúng 10% vẫn được tính là lệch.
  return Math.abs(share) + 1e-9 >= KM_GAP_LIMIT ? { actualMiles, plannedMiles, share } : null;
};

/** Bốn bước của một quyết toán; `undefined` khi nó đã bị hủy hoặc bị đảo. */
export const settlementStep = (status: SettlementStatus): number | undefined => {
  if (status === "CALCULATED" || status === "VALIDATION_REQUIRED") return 1;
  if (status === "IN_REVIEW") return 2;
  if (status === "APPROVED") return 3;
  return status === "LOCKED" || status === "PAYMENT_SCHEDULED" || status === "PAID" ? 4 : undefined;
};

export const isSettlementOpen = (status: SettlementStatus): boolean => (settlementStep(status) ?? 4) < 4;
