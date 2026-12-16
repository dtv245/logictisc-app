import { describe, expect, it } from "vitest";

import {
  DEFAULT_VEHICLE_IMAGE,
  VEHICLE_IMAGES,
} from "@/constants/vehicle";
import {
  formatCapacity,
  formatCapacityAlt,
  formatDriver,
  formatLocation,
  getVehicleImage,
  getVehicleStatusMeta,
  getVehicleTypeLabel,
  normalizeVi,
} from "@/utils/vehicle";

describe("vehicle display helpers", () => {
  it("keeps SEMI mapped to the tractor head image and falls back for unknown types", () => {
    expect(getVehicleImage("SEMI")).toBe(VEHICLE_IMAGES.SEMI);
    expect(getVehicleImage("SEMI_TRUCK")).toBe("/assets/vehicles/tractor-head.webp");
    expect(getVehicleImage("NEW_TYPE")).toBe(DEFAULT_VEHICLE_IMAGE);
    expect(getVehicleTypeLabel("SEMI_TRUCK")).toBe("Xe đầu kéo");
    expect(getVehicleTypeLabel("FLATBED")).toBe("Xe sàn phẳng");
  });

  it("maps lowercase backend truck statuses to Vietnamese labels and keeps unknown statuses unchanged", () => {
    expect(getVehicleStatusMeta("in_use").label).toBe("Đang vận hành");
    expect(getVehicleStatusMeta("available").label).toBe("Sẵn sàng");
    expect(getVehicleStatusMeta("maintenance").label).toBe("Bảo trì");
    expect(getVehicleStatusMeta("out_of_service").label).toBe("Ngừng hoạt động");
    expect(getVehicleStatusMeta("PENDING")).toEqual({
      label: "PENDING",
      tagColor: "default",
      dotColor: "#98A2B3",
    });
  });

  it("formats capacity, drivers, and missing locations without null output", () => {
    expect(formatCapacity(46_000)).toBe("46.000 lbs");
    expect(formatCapacityAlt(46_000)).toBe("≈ 20.865 kg");
    expect(formatDriver(null, null)).toBe("Chưa gán");
    expect(formatLocation(null, null)).toBe("Chưa cập nhật vị trí");
  });

  it("normalizes Vietnamese accents for local page search", () => {
    expect(normalizeVi("Nguyễn Văn An")).toBe("nguyen van an");
  });
});
