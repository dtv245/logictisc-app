import { describe, expect, it } from "vitest";

import {
  estimateRoadDistanceFallback,
  LOAD_SERVICE_TYPES,
  formatEstimatedDistance,
  haversineDistanceMeters,
} from "@/utils/loads/loadPricing";

describe("loadPricing", () => {
  it("tính khoảng cách Haversine và ước lượng đường bộ giữa TP.HCM và Đà Nẵng", () => {
    const hcm = { latitude: 10.762622, longitude: 106.660172 };
    const danang = { latitude: 16.0544, longitude: 108.2022 };

    const straightMeters = haversineDistanceMeters(hcm, danang);
    expect(straightMeters).toBeGreaterThan(550_000);
    expect(straightMeters).toBeLessThan(650_000);

    const fallback = estimateRoadDistanceFallback(hcm, danang);
    expect(fallback).not.toBeNull();
    expect(fallback!.distanceMeters).toBeGreaterThan(straightMeters);
    expect(fallback!.distanceKm).toBeGreaterThan(700);
    expect(fallback!.distanceMiles).toBeGreaterThan(400);
    expect(fallback!.source).toBe("fallback");
  });

  it("hiển thị theo mét khi < 1 km và theo km kèm mét khi >= 1 km", () => {
    expect(formatEstimatedDistance(750)).toBe("750 m");
    expect(formatEstimatedDistance(15_400)).toContain("km");
    expect(formatEstimatedDistance(15_400)).toContain("15.400 m");
  });

  it("không còn bảng giá viết cứng: loại dịch vụ chỉ có mã và nhãn", () => {
    expect(LOAD_SERVICE_TYPES.map((item) => item.code)).toEqual(["STANDARD", "EXPEDITED", "REEFER", "FLATBED"]);
    for (const item of LOAD_SERVICE_TYPES) {
      expect(Object.keys(item).sort()).toEqual(["code", "description", "label"]);
    }
  });
});
