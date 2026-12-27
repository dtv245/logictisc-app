import { describe, expect, it } from "vitest";

import { driverPaperRows, papersToRenew, type DriverPapers } from "@/utils/drivers/driverPaperRows";

const papers = {
  certifications: [{ active: true, expiryDate: null, expiryStatus: null, id: "c", issuedDate: "2026-01-20", issuer: "Công ty", name: "Tập huấn" }],
  "health-checks": [{ active: true, checkedDate: "2026-01-12", expiryDate: "2027-01-12", expiryStatus: "EXPIRING_SOON", facility: "Bệnh viện", id: "h" }],
  licenses: [
    { active: false, expiryDate: "2024-01-01", expiryStatus: "EXPIRED", id: "cu", issuedDate: "2014-01-01", issuedPlace: null, licenseClass: "B2", licenseNumber: "****1111" },
    { active: true, expiryDate: "2026-12-20", expiryStatus: "EXPIRED", id: "l", issuedDate: "2016-12-20", issuedPlace: "Sở GTVT", licenseClass: "C", licenseNumber: "****4821" },
  ],
} as unknown as DriverPapers;

describe("driverPaperRows", () => {
  it("gộp các loại giấy, giấy ngưng dùng xuống cuối", () => {
    const rows = driverPaperRows(papers);
    expect(rows.map(({ key }) => key)).toEqual(["licenses-l", "health-checks-h", "certifications-c", "licenses-cu"]);
    expect(rows[0]).toMatchObject({ issuedDate: "2016-12-20", number: "•••• 4821", place: "Sở GTVT", variant: "C" });
  });

  it("giấy cần làm mới: chỉ giấy đang dùng, giấy gấp nhất trước", () => {
    expect(papersToRenew(driverPaperRows(papers)).map(({ key }) => key)).toEqual(["licenses-l", "health-checks-h"]);
  });
});
