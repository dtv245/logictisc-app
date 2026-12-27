import { describe, expect, it } from "vitest";
import {
  addMinutes,
  estimateDeliveryAt,
  isDeliveryAfterPickup,
} from "@/utils/loads/loadSchedule";

describe("load schedule", () => {
  it("chặn giờ giao trước hoặc bằng giờ lấy", () => {
    const pickup = "2026-11-02T08:00:00.000Z";
    expect(isDeliveryAfterPickup(pickup, "2026-11-02T07:59:00.000Z")).toBe(false);
    expect(isDeliveryAfterPickup(pickup, pickup)).toBe(false);
  });

  it("cho phép giờ giao sau giờ lấy và bỏ trống một mốc", () => {
    expect(isDeliveryAfterPickup("2026-11-02T08:00:00.000Z", "2026-11-02T09:00:00.000Z")).toBe(true);
    expect(isDeliveryAfterPickup(null, "2026-11-02T09:00:00.000Z")).toBe(true);
    expect(isDeliveryAfterPickup("2026-11-02T08:00:00.000Z", undefined)).toBe(true);
  });

  it("cộng phút và tính ETA", () => {
    const pickup = new Date("2026-11-02T08:00:00.000Z");
    expect(addMinutes(pickup, 90)?.toISOString()).toBe("2026-11-02T09:30:00.000Z");
    expect(estimateDeliveryAt(pickup, 90)?.toISOString()).toBe(
      "2026-11-02T09:30:00.000Z",
    );
    expect(estimateDeliveryAt(pickup, null)).toBeNull();
    expect(addMinutes("không phải ngày", 30)).toBeNull();
  });

});
