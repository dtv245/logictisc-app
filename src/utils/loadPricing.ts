/**
 * Tính toán ước lượng khoảng cách (mét / km) và cước phí vận chuyển theo gói dịch vụ.
 *
 * Hàm thuần, không gọi mạng hay React hook để dễ test và tái sử dụng giữa
 * LoadForm, LoadRoutePricingPanel và LoadSummaryPanel.
 */
import { isUsableCoordinate, type GeoCoordinate } from "@/utils/routeEstimate";

export const METERS_PER_MILE = 1609.344;
export const EARTH_RADIUS_METERS = 6_371_000;
/** Hệ số đường bộ so với đường chim bay khi không gọi được OSRM. */
export const ROAD_CIRCUITY_FACTOR = 1.25;
/** Phụ phí hàng nguy hiểm (Hazmat): +20% trên tổng phí cơ bản + phí quãng đường. */
export const HAZMAT_SURCHARGE_RATE = 0.2;

export type LoadPackageType = "STANDARD" | "EXPEDITED" | "REEFER" | "FLATBED";
export type SupportedPricingCurrency = "USD" | "VND";

export interface PackageRateTier {
  baseFee: number;
  ratePerKm: number;
}

export interface LoadPackageRateConfig {
  code: LoadPackageType;
  label: string;
  description: string;
  rates: Record<SupportedPricingCurrency, PackageRateTier>;
}

export const LOAD_PACKAGE_RATES: Record<LoadPackageType, LoadPackageRateConfig> = {
  STANDARD: {
    code: "STANDARD",
    label: "Tiêu chuẩn (Standard)",
    description: "Vận chuyển hàng khô tiêu chuẩn",
    rates: {
      USD: { baseFee: 45, ratePerKm: 1.5 },
      VND: { baseFee: 500_000, ratePerKm: 18_000 },
    },
  },
  EXPEDITED: {
    code: "EXPEDITED",
    label: "Hỏa tốc (Expedited)",
    description: "Ưu tiên giao nhanh, chạy thẳng",
    rates: {
      USD: { baseFee: 85, ratePerKm: 2.4 },
      VND: { baseFee: 950_000, ratePerKm: 29_000 },
    },
  },
  REEFER: {
    code: "REEFER",
    label: "Hàng lạnh (Reefer)",
    description: "Container bảo ôn / kiểm soát nhiệt độ",
    rates: {
      USD: { baseFee: 75, ratePerKm: 2.1 },
      VND: { baseFee: 850_000, ratePerKm: 25_000 },
    },
  },
  FLATBED: {
    code: "FLATBED",
    label: "Xe sàn phẳng (Flatbed)",
    description: "Hàng quá khổ, vật liệu, thiết bị",
    rates: {
      USD: { baseFee: 65, ratePerKm: 1.9 },
      VND: { baseFee: 750_000, ratePerKm: 23_000 },
    },
  },
};

export interface DistanceEstimateDetails {
  distanceMeters: number;
  distanceKm: number;
  distanceMiles: number;
  durationMinutes: number;
  source: "osrm" | "fallback";
}

export interface LoadPriceEstimate {
  currency: SupportedPricingCurrency;
  packageType: LoadPackageType;
  packageLabel: string;
  distanceMeters: number;
  distanceKm: number;
  distanceMiles: number;
  baseFee: number;
  ratePerKm: number;
  distanceFee: number;
  hazmatSurcharge: number;
  totalAmount: number;
}

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Khoảng cách đường chim bay (mét) giữa hai tọa độ bằng công thức Haversine. */
export const haversineDistanceMeters = (
  origin: GeoCoordinate,
  destination: GeoCoordinate,
): number => {
  if (!isUsableCoordinate(origin) || !isUsableCoordinate(destination)) return 0;

  const dLat = toRadians(destination.latitude - origin.latitude);
  const dLon = toRadians(destination.longitude - origin.longitude);
  const lat1 = toRadians(origin.latitude);
  const lat2 = toRadians(destination.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
};

export const metersToDistanceDetails = (
  distanceMeters: number,
  durationMinutes: number,
  source: "osrm" | "fallback",
): DistanceEstimateDetails => {
  const safeMeters = Math.max(0, Math.round(distanceMeters));
  const distanceKm = Math.round((safeMeters / 1000) * 100) / 100;
  const rawMiles = Math.round((safeMeters / METERS_PER_MILE) * 10) / 10;
  const distanceMiles = safeMeters > 0 ? Math.max(0.1, rawMiles) : 0;

  return {
    distanceMeters: safeMeters,
    distanceKm,
    distanceMiles,
    durationMinutes: Math.max(0, Math.round(durationMinutes)),
    source,
  };
};

/** Ước lượng quãng đường bộ dự phòng (mét / km / dặm) khi OSRM không khả dụng. */
export const estimateRoadDistanceFallback = (
  origin: GeoCoordinate | null | undefined,
  destination: GeoCoordinate | null | undefined,
): DistanceEstimateDetails | null => {
  if (!isUsableCoordinate(origin) || !isUsableCoordinate(destination)) return null;
  const straightMeters = haversineDistanceMeters(origin, destination);
  if (straightMeters <= 0) return null;

  const estimatedMeters = Math.round(straightMeters * ROAD_CIRCUITY_FACTOR);
  // Tốc độ trung bình xe tải đường trường ~65 km/h
  const durationMinutes = Math.max(1, Math.round((estimatedMeters / 1000 / 65) * 60));
  return metersToDistanceDetails(estimatedMeters, durationMinutes, "fallback");
};

/** Định dạng khoảng cách rõ ràng theo mét (< 1 km) hoặc km kèm mét (>= 1 km). */
export const formatEstimatedDistance = (distanceMeters: number): string => {
  const safeMeters = Math.max(0, Math.round(distanceMeters));
  if (safeMeters < 1000) {
    return `${safeMeters.toLocaleString("vi-VN")} m`;
  }
  const km = safeMeters / 1000;
  const formattedKm = km.toLocaleString("vi-VN", {
    maximumFractionDigits: km < 10 ? 2 : 1,
  });
  return `${formattedKm} km (${safeMeters.toLocaleString("vi-VN")} m)`;
};

export const resolvePackageConfig = (packageType?: unknown): LoadPackageRateConfig => {
  const normalized = typeof packageType === "string" ? packageType.trim().toUpperCase() : "";
  if (normalized in LOAD_PACKAGE_RATES) {
    return LOAD_PACKAGE_RATES[normalized as LoadPackageType];
  }
  return LOAD_PACKAGE_RATES.STANDARD;
};

export const resolvePricingCurrency = (currency?: unknown): SupportedPricingCurrency => {
  const normalized = typeof currency === "string" ? currency.trim().toUpperCase() : "";
  return normalized === "VND" ? "VND" : "USD";
};

const roundMoney = (amount: number, currency: SupportedPricingCurrency): number => {
  if (currency === "VND") {
    return Math.round(amount / 1000) * 1000;
  }
  return Math.round(amount * 100) / 100;
};

export const formatPricingMoney = (
  amount: number,
  currency: SupportedPricingCurrency,
): string => {
  if (currency === "VND") {
    return `${Math.round(amount).toLocaleString("vi-VN")} VND`;
  }
  return `${amount.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
};

/** Tính giá cước ước lượng dựa trên khoảng cách (mét), gói dịch vụ và cờ hàng nguy hiểm. */
export const calculateLoadPriceEstimate = (params: {
  distanceMeters: number;
  packageType?: unknown;
  isHazmat?: boolean;
  currency?: unknown;
}): LoadPriceEstimate => {
  const currency = resolvePricingCurrency(params.currency);
  const pkg = resolvePackageConfig(params.packageType);
  const tier = pkg.rates[currency];
  const safeMeters = Math.max(0, Math.round(params.distanceMeters));
  const distanceKm = Math.round((safeMeters / 1000) * 100) / 100;
  const rawMiles = Math.round((safeMeters / METERS_PER_MILE) * 10) / 10;
  const distanceMiles = safeMeters > 0 ? Math.max(0.1, rawMiles) : 0;

  const baseFee = tier.baseFee;
  const distanceFee = roundMoney(distanceKm * tier.ratePerKm, currency);
  const subtotal = baseFee + distanceFee;
  const hazmatSurcharge = params.isHazmat
    ? roundMoney(subtotal * HAZMAT_SURCHARGE_RATE, currency)
    : 0;
  const totalAmount = roundMoney(subtotal + hazmatSurcharge, currency);

  return {
    currency,
    packageType: pkg.code,
    packageLabel: pkg.label,
    distanceMeters: safeMeters,
    distanceKm,
    distanceMiles,
    baseFee,
    ratePerKm: tier.ratePerKm,
    distanceFee,
    hazmatSurcharge,
    totalAmount,
  };
};
