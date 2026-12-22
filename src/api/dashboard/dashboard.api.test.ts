import { describe, expect, it } from "vitest";
import {
  calculateDelta,
  calculateDriverScore,
  calculateProfit,
} from "@/utils/dashboard/calculations";
import {
  computeReportDateWindows,
  normalizeWidgetError,
  serializeReportDateRange,
} from "@/api/dashboard/dashboard.api";

describe("Dashboard Calculations", () => {
  describe("calculateDelta", () => {
    it("calculates positive delta and percentage", () => {
      const result = calculateDelta(120, 100);
      expect(result.delta).toBe(20);
      expect(result.percent).toBe(20);
    });

    it("calculates negative delta and percentage", () => {
      const result = calculateDelta(80, 100);
      expect(result.delta).toBe(-20);
      expect(result.percent).toBe(-20);
    });

    it("returns null percent when previous is 0", () => {
      const result = calculateDelta(50, 0);
      expect(result.delta).toBe(50);
      expect(result.percent).toBeNull();
    });

    it("handles null or undefined inputs", () => {
      const result = calculateDelta(null, 100);
      expect(result.delta).toBe(0);
      expect(result.percent).toBeNull();
    });
  });

  describe("calculateProfit", () => {
    it("calculates profit and margin percentage", () => {
      const result = calculateProfit(1000, 800);
      expect(result.profit).toBe(200);
      expect(result.marginPercent).toBe(20);
    });

    it("handles zero revenue", () => {
      const result = calculateProfit(0, 100);
      expect(result.profit).toBe(-100);
      expect(result.marginPercent).toBeNull();
    });
  });

  describe("calculateDriverScore", () => {
    it("calculates composite score correctly", () => {
      const weights = { onTimeWeight: 0.4, productivityWeight: 0.3, revenueWeight: 0.3 };
      const score = calculateDriverScore(
        { onTimePercent: 100, miles: 15000, revenue: 50000, exceptionsCount: 0 },
        weights,
        { maxMiles: 15000, maxRevenue: 50000 },
      );
      // 100*0.4 + 1.0*0.3*100 + 1.0*0.3*100 = 40 + 30 + 30 = 100
      expect(score).toBe(100);
    });

    it("applies penalty for exceptions", () => {
      const weights = { onTimeWeight: 0.4, productivityWeight: 0.3, revenueWeight: 0.3 };
      const score = calculateDriverScore(
        { onTimePercent: 100, miles: 15000, revenue: 50000, exceptionsCount: 2 },
        weights,
        { maxMiles: 15000, maxRevenue: 50000 },
      );
      // 100 - (2 * 2) = 96
      expect(score).toBe(96);
    });

    it("clamps score between 0 and 100", () => {
      const weights = { onTimeWeight: 0.4, productivityWeight: 0.3, revenueWeight: 0.3 };
      const lowScore = calculateDriverScore(
        { onTimePercent: 10, miles: 100, revenue: 200, exceptionsCount: 50 },
        weights,
      );
      expect(lowScore).toBe(0);
    });
  });
});

describe("Dashboard Report Parameter Serialization", () => {
  describe("serializeReportDateRange", () => {
    it("serializes date range to YYYY-MM-DD format", () => {
      const range = serializeReportDateRange("2026-09-16", "2026-10-16");
      expect(range.from).toBe("2026-09-16");
      expect(range.to).toBe("2026-10-16");
    });

    it("falls back to default 30-day window when from is missing", () => {
      const range = serializeReportDateRange(null, "2026-10-16", 30);
      expect(range.from).toBe("2026-09-16");
      expect(range.to).toBe("2026-10-16");
    });
  });

  describe("computeReportDateWindows", () => {
    it("computes current and previous comparison windows with YYYY-MM-DD formats", () => {
      const windows = computeReportDateWindows("2026-09-16", "2026-10-16");
      expect(windows.current.from).toBe("2026-09-16");
      expect(windows.current.to).toBe("2026-10-16");
      // Previous window should be immediately before current
      expect(windows.previous.to).toBe("2026-09-15");
      expect(windows.previous.from).toBe("2026-08-16");
    });
  });
});

describe("normalizeWidgetError", () => {
  it("translates 403 to friendly Vietnamese message", () => {
    const error = normalizeWidgetError({ statusCode: 403, code: "FORBIDDEN" });
    expect(error.statusCode).toBe(403);
    expect(error.message).toBe("Không có quyền xem thông tin này");
  });

  it("translates 404 to friendly Vietnamese message", () => {
    const error = normalizeWidgetError({ statusCode: 404, code: "RESOURCE_NOT_FOUND" });
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Dữ liệu hoặc báo cáo chưa khả dụng");
  });

  it("translates 400 with invalid type to friendly Vietnamese message without technical leak", () => {
    const error = normalizeWidgetError({
      statusCode: 400,
      code: "MALFORMED_REQUEST",
      message: "Request parameter has an invalid type",
      response: {
        status: 400,
        data: {
          code: "MALFORMED_REQUEST",
          message: "Request parameter has an invalid type",
          requestId: "req-123",
        },
      },
    });
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Tham số báo cáo không hợp lệ");
    expect(error.message).not.toContain("invalid type");
    expect(error.requestId).toBe("req-123");
  });

  it("translates 500 unexpected error to friendly Vietnamese message without technical leak", () => {
    const error = normalizeWidgetError({
      statusCode: 500,
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
      response: {
        status: 500,
        data: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred",
          requestId: "req-500",
        },
      },
    });
    expect(error.statusCode).toBe(500);
    expect(error.message).toBe("Dữ liệu tạm thời không khả dụng. Vui lòng thử lại sau.");
    expect(error.message).not.toContain("unexpected error");
    expect(error.requestId).toBe("req-500");
  });

  it("handles null or undefined safely", () => {
    const error = normalizeWidgetError(null);
    expect(error.message).toBe("Đã xảy ra lỗi không xác định");
  });
});
