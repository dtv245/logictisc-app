import { describe, expect, it } from "vitest";

import {
  calculateLoadPriceEstimate,
  estimateRoadDistanceFallback,
  formatEstimatedDistance,
  haversineDistanceMeters,
} from "@/utils/loadPricing";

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

  it("tính cước phí khác nhau theo gói dịch vụ khách chọn và cộng phụ phí Hazmat", () => {
    const standard = calculateLoadPriceEstimate({
      distanceMeters: 100_000,
      packageType: "STANDARD",
      currency: "USD",
    });
    const expedited = calculateLoadPriceEstimate({
      distanceMeters: 100_000,
      packageType: "EXPEDITED",
      currency: "USD",
    });
    const expeditedHazmat = calculateLoadPriceEstimate({
      distanceMeters: 100_000,
      packageType: "EXPEDITED",
      isHazmat: true,
      currency: "USD",
    });

    // STANDARD: 45 + 100 * 1.5 = 195 USD
    expect(standard.distanceKm).toBe(100);
    expect(standard.totalAmount).toBe(195);

    // EXPEDITED: 85 + 100 * 2.4 = 325 USD
    expect(expedited.totalAmount).toBe(325);
    expect(expedited.totalAmount).toBeGreaterThan(standard.totalAmount);

    // EXPEDITED + Hazmat (+20%): 325 + 65 = 390 USD
    expect(expeditedHazmat.hazmatSurcharge).toBe(65);
    expect(expeditedHazmat.totalAmount).toBe(390);
  });

  it("hỗ trợ tính cước theo VND và làm tròn theo nghìn đồng", () => {
    const vndEstimate = calculateLoadPriceEstimate({
      distanceMeters: 10_000,
      packageType: "REEFER",
      currency: "VND",
    });
    // REEFER VND: 850_000 + 10 * 25_000 = 1_100_000
    expect(vndEstimate.totalAmount).toBe(1_100_000);
  });
});
