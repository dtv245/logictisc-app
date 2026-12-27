/** Cách ghi xe trên mọi màn: biển số, hãng đời, loại thùng, tải trọng và tình trạng. */
import type { TFunction } from "i18next";

import type { Truck } from "@/types/trucks/truck.types";

/** Đúng danh sách ở `GET /api/meta/enums`. */
export const TRUCK_STATUSES = ["AVAILABLE", "IN_USE", "MAINTENANCE", "OUT_OF_SERVICE"] as const;
export const TRUCK_TYPES = ["SEMI_TRUCK", "FLATBED", "BOX_TRUCK", "TANKER", "REEFER"] as const;

type TruckText = Partial<Pick<Truck, "licensePlate" | "make" | "model" | "number" | "type" | "vehicleCapacity" | "year">>;

export const truckPlate = ({ licensePlate, number }: TruckText): string => licensePlate?.trim() || number?.trim() || "—";

export const truckModel = ({ make, model, year }: TruckText): string =>
  [make?.trim(), model?.trim(), year].filter(Boolean).join(" ");

export const truckStatusLabel = (status: string, t: TFunction): string =>
  t(`trucks.status.${status.trim().toUpperCase()}`, { defaultValue: status });

export const truckTypeLabel = (type: string, t: TFunction): string =>
  t(`trucks.types.${type.trim().toUpperCase()}`, { defaultValue: type });

/** Tải trọng backend lưu sẵn bằng kg. */
export const truckCapacity = (capacity: number | null | undefined, locale: string): string =>
  capacity == null ? "—" : `${capacity.toLocaleString(locale)} kg`;

/** Ví dụ "Thùng kín 3,5 tấn"; chưa có tải trọng thì chỉ ghi loại thùng. */
export const truckBody = ({ type, vehicleCapacity }: TruckText, t: TFunction, locale: string): string => {
  const label = type ? truckTypeLabel(type, t) : "";
  if (!vehicleCapacity) return label || "—";
  const tons = (vehicleCapacity / 1000).toLocaleString(locale, { maximumFractionDigits: 1 });
  return t("trucks.bodyTons", { tons, type: label }).trim();
};
