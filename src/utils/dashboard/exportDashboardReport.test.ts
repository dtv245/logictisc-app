import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  formatCsvCell,
  buildCsvContent,
  downloadCsvFile,
  exportEconomicOverviewCsv,
  exportDriversLeaderboardCsv,
  exportCorridorsCsv,
  triggerDashboardPrint,
} from "@/utils/dashboard/exportDashboardReport";
import type { CorridorRow, DriverRow, EconomicPeriodRow } from "@/utils/dashboard/economicOverview";

describe("exportDashboardReport utils", () => {
  let createdElements: HTMLAnchorElement[] = [];
  let clickedElements: HTMLAnchorElement[] = [];
  let createObjectURLMock: ReturnType<typeof vi.fn>;
  let revokeObjectURLMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createdElements = [];
    clickedElements = [];

    createObjectURLMock = vi.fn().mockReturnValue("blob:http://localhost/mock-blob-id");
    revokeObjectURLMock = vi.fn();
    window.URL.createObjectURL = createObjectURLMock;
    window.URL.revokeObjectURL = revokeObjectURLMock;

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName === "a") {
        const anchor = el as HTMLAnchorElement;
        createdElements.push(anchor);
        vi.spyOn(anchor, "click").mockImplementation(() => {
          clickedElements.push(anchor);
        });
      }
      return el;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("formatCsvCell", () => {
    it("handles null and undefined values", () => {
      expect(formatCsvCell(null)).toBe("");
      expect(formatCsvCell(undefined)).toBe("");
    });

    it("leaves simple text and numbers untouched", () => {
      expect(formatCsvCell("Hà Nội")).toBe("Hà Nội");
      expect(formatCsvCell(12345)).toBe("12345");
    });

    it("escapes commas by wrapping with double quotes", () => {
      expect(formatCsvCell("Hà Nội, Hải Phòng")).toBe('"Hà Nội, Hải Phòng"');
    });

    it("escapes double quotes by doubling them and wrapping", () => {
      expect(formatCsvCell('Xe "Đầu kéo"')).toBe('"Xe ""Đầu kéo"""');
    });

    it("escapes strings containing newlines", () => {
      expect(formatCsvCell("Dòng 1\nDòng 2")).toBe('"Dòng 1\nDòng 2"');
    });
  });

  describe("buildCsvContent", () => {
    it("joins headers and rows with CRLF", () => {
      const headers = ["Mã", "Tên", "Doanh thu"];
      const rows = [
        ["1", "Nguyễn Văn A", 500000],
        ["2", "Trần Văn B", 650000],
      ];
      const csv = buildCsvContent(headers, rows);
      expect(csv).toBe("Mã,Tên,Doanh thu\r\n1,Nguyễn Văn A,500000\r\n2,Trần Văn B,650000");
    });
  });

  describe("downloadCsvFile", () => {
    it("creates an anchor tag and triggers download with correct filename", () => {
      downloadCsvFile("test_export.csv", "A,B\r\n1,2");

      expect(createObjectURLMock).toHaveBeenCalledTimes(1);
      expect(clickedElements.length).toBe(1);
      expect(clickedElements[0].getAttribute("download")).toBe("test_export.csv");
      expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:http://localhost/mock-blob-id");
    });
  });

  describe("exportEconomicOverviewCsv", () => {
    it("exports economic series in VND with summary, leaving unknown values blank", async () => {
      const sampleData: EconomicPeriodRow[] = [
        { label: "11/2026", revenue: 10000, operatingCost: 7000, netProfit: 3000, otdPercent: 98.5, onTimeLoads: 197, eligibleLoads: 200, growthRate: 12.4 },
        { label: "12/2026", revenue: 5000, operatingCost: null, netProfit: null, otdPercent: null, onTimeLoads: 0, eligibleLoads: 0, growthRate: -50 },
      ];

      exportEconomicOverviewCsv(sampleData, "6_Thang", {
        totalRevenue: 15000,
        totalCost: null,
        netProfit: null,
        marginPercent: null,
        growthRate: -50,
        otdPercent: 98.5,
        onTimeLoads: 197,
        eligibleLoads: 200,
      });

      expect(clickedElements.length).toBe(1);
      const filename = clickedElements[0].getAttribute("download");
      expect(filename).toContain("Bao_Cao_Kinh_Te_Doanh_Thu_TMS_6_Thang");
      expect(filename).toContain(".csv");
      const csv = await (createObjectURLMock.mock.calls[0]?.[0] as Blob).text();
      expect(csv).toContain("12/2026,5000,,,0,0,,-50%");
      expect(csv).toContain("TỔNG CỘNG,15000,,,197,200,98.5%,-50%");
    });
  });

  describe("exportDriversLeaderboardCsv", () => {
    it("exports driver leaderboard correctly", () => {
      const sampleDrivers: DriverRow[] = [
        {
          id: "drv-1",
          rank: 1,
          name: "Nguyễn Văn Thành",
          initials: "NT",
          completedLoads: 24,
          totalMiles: 80,
          loadsPercent: 100,
          revenue: 15000,
          onTimePercent: 99.2,
          score: 91.5,
          exceptionsCount: 0,
        },
      ];

      exportDriversLeaderboardCsv(sampleDrivers);
      expect(clickedElements.length).toBe(1);
      expect(clickedElements[0].getAttribute("download")).toContain("Bang_Xep_Hang_Top_Tai_Xe_TMS");
    });
  });

  describe("exportCorridorsCsv", () => {
    it("exports key corridors correctly", () => {
      const sampleCorridors: CorridorRow[] = [
        { name: "TP.HCM ⇄ Bình Dương", loadCount: 98, revenue: 128500, marginPercent: 21.4, share: 0.98 },
      ];

      exportCorridorsCsv(sampleCorridors);
      expect(clickedElements.length).toBe(1);
      expect(clickedElements[0].getAttribute("download")).toContain("Bao_Cao_Tuyen_Van_Chuyen_Trong_Diem_TMS");
    });

    it("writes VND amounts unchanged, with no exchange-rate conversion", async () => {
      exportCorridorsCsv([{ name: "HN ⇄ HP", loadCount: 64, revenue: 2_787_520_000, marginPercent: null, share: 0.81 }]);
      const blob = createObjectURLMock.mock.calls[0]?.[0] as Blob;
      const csv = await blob.text();
      expect(csv).toContain("Doanh thu tạo ra (₫)");
      expect(csv).toContain("2787520000");
      expect(csv).not.toContain("$");
    });
  });

  describe("triggerDashboardPrint", () => {
    it("calls window.print", () => {
      const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
      triggerDashboardPrint();
      expect(printSpy).toHaveBeenCalledTimes(1);
    });
  });
});
