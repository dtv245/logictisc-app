import { beforeEach, describe, expect, it, vi } from "vitest";

const transport = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/apiClient", () => ({
  getLogisticsApiClient: () => ({ instance: transport }),
}));

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";

describe("driverAttendanceApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    transport.get.mockResolvedValue({ data: {} });
    transport.post.mockResolvedValue({ data: {} });
    transport.put.mockResolvedValue({ data: {} });
  });

  it("uses admin/dispatcher driver attendance routes and drops undefined query params", async () => {
    await driverAttendanceApi.getDriverTimeline("driver-1", { from: "2026-12-10", to: "2026-12-16" });
    expect(transport.get).toHaveBeenCalledWith("/api/drivers/driver-1/attendance/timeline", {
      headers: { "Cache-Control": "no-store" },
      params: { from: "2026-12-10", to: "2026-12-16" },
    });

    await driverAttendanceApi.createManualShift("driver-1", {
      checkInAt: "2026-12-16T08:00:00+07:00",
      checkOutAt: "2026-12-16T17:00:00+07:00",
      breakMinutes: 60,
      reason: "Chấm công hộ",
    });
    expect(transport.post).toHaveBeenCalledWith(
      "/api/drivers/driver-1/attendance/shifts",
      expect.objectContaining({ reason: "Chấm công hộ", breakMinutes: 60 }),
      expect.anything(),
    );

    await driverAttendanceApi.updateShift("driver-1", "shift-1", {
      checkInAt: "2026-12-16T08:00:00+07:00",
      checkOutAt: "2026-12-16T17:00:00+07:00",
      reason: "Sửa giờ",
      expectedVersion: 2,
    });
    expect(transport.put).toHaveBeenCalledWith(
      "/api/drivers/driver-1/attendance/shifts/shift-1",
      expect.objectContaining({ expectedVersion: 2 }),
      expect.anything(),
    );

    await driverAttendanceApi.voidShift("driver-1", "shift-1", { reason: "Hủy ca" });
    expect(transport.post).toHaveBeenCalledWith(
      "/api/drivers/driver-1/attendance/shifts/shift-1/void",
      { reason: "Hủy ca" },
      expect.anything(),
    );

    await driverAttendanceApi.getOverview({ page: 1, pageSize: 20, driverId: undefined, status: undefined });
    expect(transport.get).toHaveBeenCalledWith("/api/drivers/attendance/overview", {
      headers: { "Cache-Control": "no-store" },
      params: { page: 1, pageSize: 20 },
    });
  });

  it("approves and rejects adjustment requests through the moderation endpoints", async () => {
    await driverAttendanceApi.approveAdjustment("adjustment-1", { reviewNote: "OK" });
    expect(transport.post).toHaveBeenCalledWith(
      "/api/drivers/attendance/adjustments/adjustment-1/approve",
      { reviewNote: "OK" },
      expect.anything(),
    );

    await driverAttendanceApi.rejectAdjustment("adjustment-1", { reviewNote: "Không hợp lệ" });
    expect(transport.post).toHaveBeenCalledWith(
      "/api/drivers/attendance/adjustments/adjustment-1/reject",
      { reviewNote: "Không hợp lệ" },
      expect.anything(),
    );

    await driverAttendanceApi.listAdjustments({ status: "PENDING", page: 1, pageSize: 20 });
    expect(transport.get).toHaveBeenCalledWith("/api/drivers/attendance/adjustments", {
      headers: { "Cache-Control": "no-store" },
      params: { status: "PENDING", page: 1, pageSize: 20 },
    });
  });
});
