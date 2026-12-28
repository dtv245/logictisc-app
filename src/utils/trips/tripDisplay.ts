/**
 * Hàm thuần chuẩn hóa hiển thị thông tin chuyến xe (Trip) và điểm dừng (Stop):
 * - Dịch trạng thái chuyến, loại điểm dừng, trạng thái điểm dừng, vai trò tài xế
 * - Khử trùng địa chỉ (VD: "Hồ Chí Minh, Hồ Chí Minh" -> "Hồ Chí Minh")
 * - Định dạng thời lượng hành trình & thời gian dừng rõ ràng
 */

import type { TFunction } from "i18next";

import type { StatusTone } from "@/types/status.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { convertDistance, formatDistance } from "@/utils/formatters/distance";
import { statusTone } from "@/utils/status/statusTone";

const normalizeKey = (value?: string | null): string =>
  (value ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");

export const getTripStatusLabel = (
  status: string | null | undefined,
  t: TFunction,
): string => {
  const key = normalizeKey(status);
  switch (key) {
    case "DRAFT":
      return t("trips.statusLabels.DRAFT", { defaultValue: "Bản nháp" });
    case "PLANNED":
      return t("trips.statusLabels.PLANNED", { defaultValue: "Chờ phát lệnh" });
    // Chuyến ACTIVE là đã phát lệnh, chưa chạy; đang chạy là IN_PROGRESS.
    case "ACTIVE":
    case "DISPATCHED":
      return t("trips.statusLabels.DISPATCHED", { defaultValue: "Đã phát lệnh" });
    case "IN_TRANSIT":
    case "IN_PROGRESS":
      return t("trips.statusLabels.IN_TRANSIT", { defaultValue: "Đang chạy" });
    case "COMPLETED":
    case "DELIVERED":
      return t("trips.statusLabels.COMPLETED", { defaultValue: "Hoàn thành" });
    case "CANCELLED":
    case "CANCELED":
      return t("trips.statusLabels.CANCELLED", { defaultValue: "Đã hủy" });
    default:
      return status?.trim() || "—";
  }
};

export const getStopTypeMeta = (
  type: string | null | undefined,
  t: TFunction,
): { label: string; color: string } => {
  const key = normalizeKey(type);
  if (key.includes("PICKUP")) {
    return {
      label: t("trips.stopTypes.PICKUP", { defaultValue: "Lấy hàng" }),
      color: "blue",
    };
  }
  if (key.includes("DELIVERY")) {
    return {
      label: t("trips.stopTypes.DELIVERY", { defaultValue: "Giao hàng" }),
      color: "purple",
    };
  }
  if (key.includes("TERMINAL")) {
    return {
      label: t("trips.stopTypes.TERMINAL", { defaultValue: "Bãi / Trạm trung chuyển" }),
      color: "geekblue",
    };
  }
  if (key.includes("BREAK")) {
    return {
      label: t("trips.stopTypes.BREAK", { defaultValue: "Nghỉ giữa chặng" }),
      color: "orange",
    };
  }
  return {
    label: type?.trim() || t("trips.stopTypes.OTHER", { defaultValue: "Điểm dừng" }),
    color: "default",
  };
};

const getStopStatusLabel = (
  status: string | null | undefined,
  t: TFunction,
): string => {
  const key = normalizeKey(status);
  switch (key) {
    case "DEPARTED":
      return t("trips.stopStatuses.DEPARTED", { defaultValue: "Đã rời điểm" });
    case "SERVICE_COMPLETED":
      return t("trips.stopStatuses.SERVICE_COMPLETED", { defaultValue: "Hoàn tất bốc/dỡ" });
    case "SERVICE_STARTED":
      return t("trips.stopStatuses.SERVICE_STARTED", { defaultValue: "Đang bốc/dỡ hàng" });
    case "ARRIVED":
      return t("trips.stopStatuses.ARRIVED", { defaultValue: "Đã đến điểm" });
    case "EN_ROUTE":
      return t("trips.stopStatuses.EN_ROUTE", { defaultValue: "Đang di chuyển tới" });
    case "PENDING":
    default:
      return t("trips.stopStatuses.PENDING", { defaultValue: "Chờ thực hiện" });
  }
};

export const getStopStatusMeta = (
  status: string | null | undefined,
  t: TFunction,
): { label: string; tone: StatusTone } => ({
  label: getStopStatusLabel(status, t),
  tone: statusTone(normalizeKey(status), "stops"),
});

export const getAssignmentRoleLabel = (
  role: string | null | undefined,
  t: TFunction,
): string => {
  const key = normalizeKey(role);
  switch (key) {
    case "PRIMARY":
      return t("trips.driverAssignments.roles.PRIMARY", { defaultValue: "Tài xế chính" });
    case "SECONDARY":
      return t("trips.driverAssignments.roles.SECONDARY", { defaultValue: "Tài xế phụ" });
    case "TEAM":
      return t("trips.driverAssignments.roles.TEAM", { defaultValue: "Lái đôi (Team)" });
    case "RELIEF":
      return t("trips.driverAssignments.roles.RELIEF", { defaultValue: "Tài xế thay ca" });
    default:
      return role?.trim() || "—";
  }
};

export const formatStopAddress = (
  stop: Pick<
    TripStopExecution,
    "addressLine1" | "addressLine2" | "addressCity" | "addressState"
  >,
): string => {
  const rawParts = [
    stop.addressLine1,
    stop.addressLine2,
    stop.addressCity,
    stop.addressState,
  ];
  const deduplicated: string[] = [];
  const seen = new Set<string>();

  for (const part of rawParts) {
    const trimmed = part?.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLocaleLowerCase("vi-VN");
    if (seen.has(lower)) continue;
    seen.add(lower);
    deduplicated.push(trimmed);
  }

  return deduplicated.join(", ");
};

export const formatTripDuration = (
  minutes: number | null | undefined,
  t: TFunction,
): string => {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes < 0) {
    return "—";
  }
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const remaining = rounded % 60;
  if (hours === 0) {
    return t("trips.duration.minutesOnly", {
      defaultValue: "{{minutes}} phút",
      minutes: remaining,
    });
  }
  if (remaining === 0) {
    return t("trips.duration.hoursOnly", {
      defaultValue: "{{hours}} giờ",
      hours,
    });
  }
  return t("trips.duration.hoursMinutes", {
    defaultValue: "{{hours}} giờ {{minutes}} phút",
    hours,
    minutes: remaining,
  });
};

export const isClosedTripStatus = (status?: string | null): boolean => {
  const key = normalizeKey(status);
  return key === "COMPLETED" || key === "DELIVERED" || key === "CANCELLED" || key === "CANCELED";
};

/**
 * Đổi km nhập trên form sang dặm để gửi backend. Giữ 6 số lẻ như backend lưu: tiền lương nhân
 * trên số dặm này, 3 số lẻ làm 100 km với 3.000 đ/km chỉ ra 299.999 đ.
 */
export const tripKmToMiles = (km: number): number => {
  const miles = convertDistance(km, "km", "mi");
  return Math.round(miles * 1e6) / 1e6;
};

/** Bản ghi backend (dặm) → giá trị ô nhập (km). */
export const toTripFormValues = (trip: Record<string, unknown>): Record<string, unknown> => ({
  ...trip,
  totalDistanceKm:
    Math.round(convertDistance(Number(trip.totalDistance ?? 0), "mi", "km") * 10) / 10,
});

/** Giá trị ô nhập → payload sửa; quãng đường không đổi thì gửi lại đúng số dặm đã lưu. */
export const toTripUpdateValues = (
  { totalDistanceKm, ...values }: Record<string, unknown>,
  trip: Record<string, unknown>,
): Record<string, unknown> => ({
  ...values,
  truckId: values.truckId ?? null,
  totalDistance:
    totalDistanceKm === toTripFormValues(trip).totalDistanceKm
      ? trip.totalDistance
      : tripKmToMiles(Number(totalDistanceKm ?? 0)),
});

/** Định dạng khoảng cách backend (dặm) sang km đồng bộ với màn Load và Tài xế. */
export const formatTripDistanceKm = (
  miles: number | null | undefined,
  locale = "vi-VN",
): string => {
  if (miles === null || miles === undefined || !Number.isFinite(Number(miles))) {
    return "—";
  }
  return formatDistance(Number(miles), "mi", {
    displayUnit: "km",
    locale,
    maximumFractionDigits: 1,
  });
};

/** Số km không kèm đơn vị, cho cột bảng đã ghi "Km" ở tiêu đề. */
export const formatTripKm = (miles: number | null | undefined, locale = "vi-VN"): string =>
  miles === null || miles === undefined || !Number.isFinite(Number(miles))
    ? "—"
    : convertDistance(Number(miles), "mi", "km").toLocaleString(locale, { maximumFractionDigits: 0 });

/** Quãng đường kế hoạch; bản ghi cũ chỉ có `totalDistance`. */
export const plannedTripMiles = (
  trip: Pick<Trip, "plannedDistanceMiles" | "totalDistance">,
): number | null | undefined => trip.plannedDistanceMiles ?? trip.totalDistance;

