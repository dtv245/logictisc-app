import { afterEach, describe, expect, it, vi } from "vitest";

import { buildCsvContent, downloadCsvFile, formatCsvCell } from "@/utils/export/csv";

afterEach(() => vi.restoreAllMocks());

describe("formatCsvCell", () => {
  it("để trống khi chưa có số, giữ nguyên chữ và số thường", () => {
    expect([null, undefined, "Hà Nội", 12345, -5].map(formatCsvCell)).toEqual(["", "", "Hà Nội", "12345", "-5"]);
  });

  it("bọc nháy khi có dấu phẩy, dấu nháy hoặc xuống dòng", () => {
    expect(formatCsvCell("Hà Nội, Hải Phòng")).toBe('"Hà Nội, Hải Phòng"');
    expect(formatCsvCell('Kho "A"')).toBe('"Kho ""A"""');
    expect(formatCsvCell("dòng 1\ndòng 2")).toBe('"dòng 1\ndòng 2"');
  });

  it("chữ trông như công thức không chạy được khi mở bằng Excel", () => {
    expect(formatCsvCell("=1+1")).toBe("'=1+1");
    expect(formatCsvCell('@SUM("a")')).toBe('"\'@SUM(""a"")"');
  });
});

it("nối tiêu đề và các dòng", () => {
  expect(buildCsvContent(["Tuyến", "Lãi"], [["A - B", 5], ["C", null]])).toBe("Tuyến,Lãi\r\nA - B,5\r\nC,");
});

it("tải tệp về với dấu đầu tệp để Excel đọc đúng tiếng Việt", async () => {
  let file: Blob | undefined;
  URL.createObjectURL = vi.fn((blob: Blob) => ((file = blob), "blob:test"));
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe("tuyen.csv");
  });
  downloadCsvFile("tuyen.csv", "Tuyến");
  expect(click).toHaveBeenCalledOnce();
  const reader = new FileReader();
  const loaded = new Promise((resolve) => reader.addEventListener("load", resolve));
  reader.readAsArrayBuffer(file as Blob);
  await loaded;
  expect([...new Uint8Array(reader.result as ArrayBuffer).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test");
});
