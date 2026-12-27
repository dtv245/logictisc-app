/** Đơn đang nhập đã đủ thông tin để xếp xe chưa, và còn thiếu gì. */
import type { LoadGoodsRow } from "@/types/loads/loadItems.types";
import { goodsTotals } from "@/utils/loads/loadGoods";
import { estimateDeliveryAt, isDeliveryAfterPickup, type DateInput } from "@/utils/loads/loadSchedule";

type FormValues = Record<string, unknown>;

export interface ReadinessCheck {
  key: "route" | "schedule" | "goods" | "weight" | "price";
  /** Khóa chữ của từng thứ còn thiếu; rỗng là đạt. */
  missing: string[];
  /** Đã nhập một phần nhưng chưa đủ hoặc chưa đúng; chưa nhập gì thì không phải lỗi. */
  isStarted: boolean;
  /** Tên các dòng hàng còn thiếu số kg. */
  rows?: string[];
}

const ADDRESS_PARTS = ["Line1", "City", "State", "ZipCode", "Country"];
const isFilled = (value: unknown) => value !== undefined && value !== null && String(value).trim() !== "";

export const hasAddress = (values: FormValues, stop: "origin" | "destination") =>
  ADDRESS_PARTS.every((part) => isFilled(values[`${stop}Address${part}`]));

const missingSchedule = (values: FormValues, durationMinutes: number | null): string[] => {
  const pickup = values.requestedPickupDate as DateInput;
  const delivery = values.requestedDeliveryDate as DateInput;
  const missing = [!isFilled(pickup) && "pickupTime", !isFilled(delivery) && "deliveryTime"].filter((key) => key !== false);
  if (missing.length > 0) return missing;
  if (!isDeliveryAfterPickup(pickup, delivery)) return ["deliveryOrder"];
  const arrival = estimateDeliveryAt(pickup, durationMinutes);
  return arrival && isDeliveryAfterPickup(delivery, arrival) ? ["deliveryTooSoon"] : [];
};

/** `durationMinutes`: thời gian chạy ước tính; chưa tính được thì không xét. */
export const loadReadiness = (values: FormValues, durationMinutes: number | null): ReadinessCheck[] => {
  const goods = goodsTotals(values.items as LoadGoodsRow[] | undefined);
  const route = [
    !isFilled(values.customerId) && "customer",
    !hasAddress(values, "origin") && "pickup",
    !hasAddress(values, "destination") && "delivery",
  ].filter((key) => key !== false);

  return [
    { key: "route", missing: route, isStarted: route.length < 3 },
    {
      key: "schedule",
      missing: missingSchedule(values, durationMinutes),
      isStarted: isFilled(values.requestedPickupDate) || isFilled(values.requestedDeliveryDate),
    },
    { key: "goods", missing: goods.packages > 0 ? [] : ["goods"], isStarted: goods.packages > 0 },
    {
      key: "weight",
      missing: goods.weightKg ? [] : ["weight"],
      isStarted: goods.packages > 0,
      rows: goods.withoutWeight.filter(Boolean),
    },
    { key: "price", missing: Number(values.deliveryCostAmount) > 0 ? [] : ["price"], isStarted: false },
  ];
};
