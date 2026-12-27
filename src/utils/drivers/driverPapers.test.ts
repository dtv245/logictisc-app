import { describe, expect, it } from "vitest";

import type { DriverExpiringItemView, DriverExpiryStatus, DriverHealthCheckView, DriverLicenseView } from "@/types/drivers/driver-profile.types";
import { currentPaper, driverBlock, nearestExpiring, paperDue } from "@/utils/drivers/driverPapers";

const NOW = new Date(2026, 11, 24, 10);
const paper = (expiryDate: string, expiryStatus: DriverExpiryStatus = "VALID", active = true) => ({ active, expiryDate, expiryStatus });
const license = (status: DriverExpiryStatus) => paper("2027-01-01", status) as DriverLicenseView;
const health = (status: DriverExpiryStatus) => paper("2027-01-01", status) as DriverHealthCheckView;

describe("giấy tờ của tài xế", () => {
  it("lấy giấy còn hiệu lực có hạn xa nhất", () => {
    expect(currentPaper([paper("2026-01-01"), paper("2029-08-14"), paper("2035-01-01", "VALID", false)])?.expiryDate).toBe("2029-08-14");
    expect(currentPaper([])).toBeUndefined();
  });

  it("nói rõ còn bao nhiêu ngày, quá hạn bao lâu hay chưa có", () => {
    expect(paperDue(paper("2029-08-14"), NOW)).toMatchObject({ state: "VALID", tone: "success" });
    expect(paperDue(paper("2027-01-12", "EXPIRING_SOON"), NOW)).toEqual({ days: 19, state: "left", tone: "warning" });
    expect(paperDue(paper("2026-12-24", "EXPIRING_SOON"), NOW)).toMatchObject({ state: "today" });
    expect(paperDue(paper("2026-12-20", "EXPIRED"), NOW)).toEqual({ days: 4, state: "over", tone: "error" });
    expect(paperDue(undefined, NOW)).toMatchObject({ state: "missing" });
  });

  it("mỗi tài xế chỉ nhắc giấy hết hạn sớm nhất", () => {
    const item = (driverId: string, itemId: string, daysUntilExpiry: number) => ({ daysUntilExpiry, driverId, itemId }) as DriverExpiringItemView;
    const nearest = nearestExpiring([item("d1", "a", 40), item("d1", "b", 12), item("d2", "c", 60)]);
    expect(nearest.get("d1")?.itemId).toBe("b");
    expect(nearest.get("d2")?.itemId).toBe("c");
  });
});

describe("có xếp chuyến được không", () => {
  it("giấy quá hạn, nghỉ phép và tạm ngưng thì chặn", () => {
    expect(driverBlock({ license: license("EXPIRED") }, "AVAILABLE")).toEqual({ kind: "paper", paper: "LICENSE" });
    expect(driverBlock({ health: health("EXPIRED"), license: license("VALID") }, "AVAILABLE")).toEqual({ kind: "paper", paper: "HEALTH_CHECK" });
    expect(driverBlock({ license: license("VALID") }, "ON_LEAVE")).toEqual({ availability: "ON_LEAVE", kind: "availability" });
  });

  it("giấy sắp hết hạn hay chưa ghi tình trạng thì vẫn cho xếp", () => {
    expect(driverBlock({ health: health("EXPIRING_SOON"), license: license("VALID") }, "OFF_DUTY")).toBeNull();
    expect(driverBlock({}, null)).toBeNull();
  });
});
