import i18next from "i18next";
import { beforeEach, describe, expect, it } from "vitest";

import { setTestLocale } from "@/tests/testLocale";

import {
  formatStopAddress,
  formatTripDistanceKm,
  formatTripDuration,
  getAssignmentRoleLabel,
  getStopStatusMeta,
  getStopTypeMeta,
  getTripStatusLabel,
  isClosedTripStatus,
  tripKmToMiles,
} from "@/utils/trips/tripDisplay";

describe("tripDisplay helpers", () => {
  beforeEach(async () => {
    await setTestLocale("vi");
  });

  it("deduplicates repeated city/state segments in stop addresses", () => {
    expect(
      formatStopAddress({
        addressLine1: "Lô A3, KCN Tân Bình",
        addressLine2: "Phường Tây Thạnh",
        addressCity: "Hồ Chí Minh",
        addressState: "Hồ Chí Minh",
      }),
    ).toBe("Lô A3, KCN Tân Bình, Phường Tây Thạnh, Hồ Chí Minh");

    expect(
      formatStopAddress({
        addressCity: "Hà Nội",
        addressState: "Hà Nội",
      }),
    ).toBe("Hà Nội");
  });

  it("localizes trip status, stop type, stop status, and driver role", () => {
    const t = i18next.t.bind(i18next);
    expect(getTripStatusLabel("COMPLETED", t)).toBe("Hoàn thành");
    expect(getTripStatusLabel("DISPATCHED", t)).toBe("Đã phát lệnh");
    expect(getStopTypeMeta("pickup", t).label).toBe("Lấy hàng");
    expect(getStopTypeMeta("break", t).label).toBe("Nghỉ giữa chặng");
    expect(getStopTypeMeta("delivery", t).label).toBe("Giao hàng");
    expect(getStopStatusMeta("DEPARTED", t).label).toBe("Đã rời điểm");
    expect(getAssignmentRoleLabel("PRIMARY", t)).toBe("Tài xế chính");
  });

  it("formats transit duration cleanly in Vietnamese", () => {
    const t = i18next.t.bind(i18next);
    expect(formatTripDuration(2400, t)).toBe("40 giờ");
    expect(formatTripDuration(95, t)).toBe("1 giờ 35 phút");
    expect(formatTripDuration(45, t)).toBe("45 phút");
  });

  it("converts km to miles for API and formats backend miles into km", () => {
    expect(tripKmToMiles(160.9344)).toBe(100);
    expect(tripKmToMiles(240.5)).toBe(149.439772);
    expect(formatTripDistanceKm(100, "en-US")).toBe("160.9 km");
    expect(formatTripDistanceKm(null, "vi-VN")).toBe("—");
    expect(formatTripDistanceKm(undefined, "vi-VN")).toBe("—");
  });

  it("detects closed trip statuses consistently", () => {
    expect(isClosedTripStatus("completed")).toBe(true);
    expect(isClosedTripStatus("CANCELLED")).toBe(true);
    expect(isClosedTripStatus("draft")).toBe(false);
    expect(isClosedTripStatus("dispatched")).toBe(false);
  });
});
