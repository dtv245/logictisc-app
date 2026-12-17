import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  formatCsvCell,
  buildCsvContent,
  downloadCsvFile,
  exportEconomicOverviewCsv,
  exportDriversLeaderboardCsv,
  exportCorridorsCsv,
  triggerDashboardPrint,
  type PeriodExportData,
  type DriverRankExportData,
  type CorridorExportData,
} from "@/utils/dashboard/exportDashboardReport";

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
    it("exports economic series in VND with summary", () => {
      const sampleData: PeriodExportData[] = [
        {
          label: "Tuần 1",
          revenue: 10000,
          operatingCost: 7000,
          netProfit: 3000,
          tripsCount: 15,
          inTransitCount: 3,
          otdPercent: 98.5,
          growthRate: 12.4,
        },
      ];

      exportEconomicOverviewCsv(sampleData, "Thang_Nay", {
        totalRevenue: 10000,
        netProfit: 3000,
        totalLoads: 15,
        deliveredLoads: 12,
        inTransitLoads: 3,
        averageOtd: 98.5,
        profitMargin: "30.0",
        growthRate: 12.4,
      });

      expect(clickedElements.length).toBe(1);
      const filename = clickedElements[0].getAttribute("download");
      expect(filename).toContain("Bao_Cao_Kinh_Te_Doanh_Thu_TMS");
      expect(filename).toContain(".csv");
    });
  });

  describe("exportDriversLeaderboardCsv", () => {
    it("exports driver leaderboard correctly", () => {
      const sampleDrivers: DriverRankExportData[] = [
        {
          id: "drv-1",
          rank: 1,
          name: "Nguyễn Văn Thành",
          vehiclePlate: "29C-882.14",
          vehicleType: "Xe tải 15T",
          completedTrips: "24 chuyến",
          revenue: 15000,
          otdRate: "99.2%",
          rating: 4.98,
          statusText: "Đang chạy",
        },
      ];

      exportDriversLeaderboardCsv(sampleDrivers);
      expect(clickedElements.length).toBe(1);
      expect(clickedElements[0].getAttribute("download")).toContain("Bang_Xep_Hang_Top_Tai_Xe_TMS");
    });
  });

  describe("exportCorridorsCsv", () => {
    it("exports key corridors correctly", () => {
      const sampleCorridors: CorridorExportData[] = [
        {
          name: "TP.HCM ⇄ Bình Dương",
          trips: "98 chuyến",
          revenue: 128500,
          otd: "99.2%",
          share: 0.98,
        },
      ];

      exportCorridorsCsv(sampleCorridors);
      expect(clickedElements.length).toBe(1);
      expect(clickedElements[0].getAttribute("download")).toContain("Bao_Cao_Tuyen_Van_Chuyen_Trong_Diem_TMS");
    });

    it("writes VND amounts unchanged, with no exchange-rate conversion", async () => {
      exportCorridorsCsv([{ name: "HN ⇄ HP", trips: "64 chuyến", revenue: 2_787_520_000, otd: "98.4%", share: 0.81 }]);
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
