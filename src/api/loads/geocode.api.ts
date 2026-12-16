/**
 * Hỗ trợ chuyển địa chỉ người dùng nhập thành tọa độ GPS (Photon OpenStreetMap)
 * và chuẩn hóa payload tạo Load theo hợp đồng `CreateLoadRequest`.
 */
import dayjs from "dayjs";

import { isUsableCoordinate, type GeoCoordinate } from "@/utils/routeEstimate";

const DEFAULT_GEOCODE_API_URL = "https://photon.komoot.io/api";
const DEFAULT_TIMEOUT_MS = 2500;
const MAX_CACHE_ENTRIES = 100;

export interface LoadAddressInput {
  line1?: unknown;
  city?: unknown;
  state?: unknown;
  zipCode?: unknown;
  country?: unknown;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
}

const geocodeCache = new Map<string, GeoCoordinate | null>();

const normalizeText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const roundCoordinate = (value: number): number => Math.round(value * 1_000_000) / 1_000_000;

const parseFiniteNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const rememberCache = (key: string, value: GeoCoordinate | null) => {
  if (geocodeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = geocodeCache.keys().next().value;
    if (oldestKey !== undefined) {
      geocodeCache.delete(oldestKey);
    }
  }
  geocodeCache.set(key, value);
};

/** Xóa cache geocoding (chỉ dùng cho unit test). */
export const clearAddressGeocodeCache = () => {
  geocodeCache.clear();
};

/**
 * Tạo danh sách truy vấn địa chỉ từ chi tiết nhất đến rộng hơn.
 * Trả rỗng nếu cả 4 trường (line1, city, state, zipCode) đều trống (tránh geocode chỉ theo quốc gia mặc định).
 */
export const buildAddressQueryCandidates = (address: LoadAddressInput): string[] => {
  const line1 = normalizeText(address.line1);
  const city = normalizeText(address.city);
  const state = normalizeText(address.state);
  const zipCode = normalizeText(address.zipCode);
  const country = normalizeText(address.country);

  if (!line1 && !city && !state && !zipCode) return [];

  const dedupeParts = (parts: string[]) => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const part of parts) {
      if (!part) continue;
      const key = part.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(part);
    }
    return result.join(", ");
  };

  const rawCandidates = [
    dedupeParts([line1, city, state, zipCode, country]),
    // Dự phòng không kèm country trường hợp người dùng nhập địa chỉ Việt Nam nhưng ô Quốc gia đang để mặc định "USA"
    line1 ? dedupeParts([line1, city, state]) : "",
    dedupeParts([city, state, country]),
    city || state ? dedupeParts([city, state]) : "",
    dedupeParts([zipCode, country]),
  ].filter((candidate) => candidate.length >= 2);

  return Array.from(new Set(rawCandidates));
};

export interface GeocodeAddressOptions {
  baseUrl?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

const fetchPhotonCandidate = async (
  query: string,
  baseUrl: string,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<GeoCoordinate | null> => {
  if (typeof fetch !== "function") return null;

  const controller = new AbortController();
  const handleExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) return null;
    externalSignal.addEventListener("abort", handleExternalAbort, { once: true });
  }
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = new URL(baseUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("limit", "1");

    const response = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return null;

    const payload = (await response.json()) as { features?: PhotonFeature[] };
    const coords = payload.features?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return null;

    const candidate: GeoCoordinate = {
      latitude: roundCoordinate(Number(coords[1])),
      longitude: roundCoordinate(Number(coords[0])),
    };
    return isUsableCoordinate(candidate) ? candidate : null;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", handleExternalAbort);
    }
  }
};

/**
 * Tra cứu tọa độ GPS từ địa chỉ bằng Photon API (có cache & timeout ngắn).
 * Luôn trả `null` khi không tìm thấy hoặc mất mạng, không ném lỗi chặn thao tác lưu.
 */
export const geocodeAddressCoordinates = async (
  address: LoadAddressInput,
  options: GeocodeAddressOptions = {},
): Promise<GeoCoordinate | null> => {
  const candidates = buildAddressQueryCandidates(address);
  if (candidates.length === 0) return null;

  const cacheKey = candidates[0].toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey) ?? null;
  }

  const baseUrl =
    options.baseUrl ?? import.meta.env.VITE_GEOCODE_API_URL ?? DEFAULT_GEOCODE_API_URL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  for (const query of candidates) {
    if (options.signal?.aborted) return null;
    const resolved = await fetchPhotonCandidate(query, baseUrl, timeoutMs, options.signal);
    if (resolved) {
      rememberCache(cacheKey, resolved);
      return resolved;
    }
  }

  if (!options.signal?.aborted) {
    rememberCache(cacheKey, null);
  }
  return null;
};

const extractAddress = (values: Record<string, unknown>, prefix: string): LoadAddressInput => ({
  line1: values[`${prefix}Line1`],
  city: values[`${prefix}City`],
  state: values[`${prefix}State`],
  zipCode: values[`${prefix}ZipCode`],
  country: values[`${prefix}Country`],
});

const resolveEndpointCoordinates = async (
  values: Record<string, unknown>,
  addressPrefix: string,
  coordinatePrefix: string,
  resolveCoordinates: (address: LoadAddressInput) => Promise<GeoCoordinate | null>,
): Promise<{ latitude: number; longitude: number }> => {
  const existingLat = parseFiniteNumber(values[`${coordinatePrefix}Latitude`]);
  const existingLng = parseFiniteNumber(values[`${coordinatePrefix}Longitude`]);
  if (existingLat !== null && existingLng !== null) {
    return { latitude: existingLat, longitude: existingLng };
  }

  const geocoded = await resolveCoordinates(extractAddress(values, addressPrefix));
  if (geocoded) {
    return geocoded;
  }

  return {
    latitude: existingLat ?? 0,
    longitude: existingLng ?? 0,
  };
};

export interface PrepareCreateLoadOptions {
  resolveCoordinates?: (address: LoadAddressInput) => Promise<GeoCoordinate | null>;
}

/**
 * Chuẩn hóa dữ liệu trước khi gọi `buildResourceMutation("loads", ...)`:
 * - Gắn đủ giá trị mặc định kỹ thuật theo `CreateLoadRequest`
 * - Chuẩn hóa ngày giờ `dayjs` sang ISO string
 * - Loại bỏ field Hazmat khi `isHazmat === false`
 * - Tự phân giải tọa độ GPS từ địa chỉ (fallback 0 nếu dịch vụ geocoding không trả về)
 *   để người dùng chỉ cần nhập địa chỉ vẫn tạo mới đơn hàng thành công.
 */
export const prepareCreateLoadValues = async (
  values: Record<string, unknown>,
  options: PrepareCreateLoadOptions = {},
): Promise<Record<string, unknown>> => {
  const resolveCoordinates = options.resolveCoordinates ?? geocodeAddressCoordinates;

  const sanitized: Record<string, unknown> = {
    isInProximity: false,
    deliveryCostCurrency: "USD",
    isHazmat: false,
    status: "draft",
    type: "STANDARD",
    source: "MANUAL",
    deliveryCostAmount: 0,
    originAddressCountry: "USA",
    destinationAddressCountry: "USA",
    ...values,
  };

  if (dayjs.isDayjs(sanitized.requestedPickupDate)) {
    sanitized.requestedPickupDate = sanitized.requestedPickupDate.toISOString();
  }
  if (dayjs.isDayjs(sanitized.requestedDeliveryDate)) {
    sanitized.requestedDeliveryDate = sanitized.requestedDeliveryDate.toISOString();
  }
  if (!sanitized.isHazmat) {
    delete sanitized.hazmatClass;
    delete sanitized.unNumber;
  }

  const [originCoords, destinationCoords] = await Promise.all([
    resolveEndpointCoordinates(sanitized, "originAddress", "originLocation", resolveCoordinates),
    resolveEndpointCoordinates(
      sanitized,
      "destinationAddress",
      "destinationLocation",
      resolveCoordinates,
    ),
  ]);

  sanitized.originLocationLatitude = originCoords.latitude;
  sanitized.originLocationLongitude = originCoords.longitude;
  sanitized.destinationLocationLatitude = destinationCoords.latitude;
  sanitized.destinationLocationLongitude = destinationCoords.longitude;

  return sanitized;
};
