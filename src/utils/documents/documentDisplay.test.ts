import { describe, expect, it } from "vitest";

import { initializeAppI18n } from "@/locales";
import type { Document } from "@/types/documents/document.types";
import { documentOwner, documentState, documentTypeLabel, fileKind, fileSize, isDocumentDeletable } from "@/utils/documents/documentDisplay";

const document = (values: Partial<Document>) => ({ ownerType: "load", ...values }) as Document;

describe("documentDisplay", () => {
  it("loại tài liệu không phân biệt hoa thường, loại lạ giữ nguyên chữ", async () => {
    const { t } = await initializeAppI18n({ locale: "vi", fallbackLocale: "vi" });
    expect(documentTypeLabel("bill_of_lading", t)).toBe("Giấy vận tải");
    expect(documentTypeLabel("BILL_OF_LADING", t)).toBe("Giấy vận tải");
    expect(documentTypeLabel("customs_form", t)).toBe("customs_form");
  });

  it("giấy quá hạn hoặc sắp hết hạn thì báo hạn thay cho trạng thái lưu", async () => {
    const { t } = await initializeAppI18n({ locale: "vi", fallbackLocale: "vi" });
    expect(documentState({ expiryStatus: "EXPIRED", status: "active" }, t)).toEqual({ label: "Quá hạn", tone: "error" });
    expect(documentState({ expiryStatus: "EXPIRING_SOON", status: "active" }, t)).toEqual({ label: "Sắp hết hạn", tone: "warning" });
    expect(documentState({ expiryStatus: "VALID", status: "active" }, t)).toEqual({ label: "Đang dùng", tone: "success" });
    expect(documentState({ status: "archived" }, t).label).toBe("Đã lưu trữ");
  });

  it("tệp gắn nhiều hồ sơ thì theo ownerType, không gắn gì thì không có hồ sơ", () => {
    expect(documentOwner(document({ loadId: "l1", ownerType: "truck", truckId: "t1" }))).toEqual({ id: "t1", resource: "trucks" });
    expect(documentOwner(document({ employeeId: "e1", ownerType: "accident" }))).toEqual({ id: "e1", resource: "drivers" });
    expect(documentOwner(document({ loadId: "l1", ownerType: "LOAD" as Document["ownerType"], truckId: "t1" })))
      .toEqual({ id: "l1", resource: "loads" });
    expect(documentOwner(document({}))).toBeNull();
  });

  it("dung lượng theo cách ghi số của ngôn ngữ", () => {
    expect(fileSize(240 * 1024, "vi-VN")).toBe("240 KB");
    expect(fileSize(1.8 * 1024 * 1024, "vi-VN")).toBe("1,8 MB");
    expect(fileSize(12, "en-US")).toBe("12 B");
    expect(fileSize(null, "vi-VN")).toBe("—");
  });

  it("nhận loại tệp theo kiểu nội dung hoặc đuôi tệp; POD không xóa được", () => {
    expect(fileKind({ contentType: "application/pdf", fileName: "a" })).toBe("pdf");
    expect(fileKind({ contentType: "", fileName: "a.JPG" })).toBe("image");
    expect(fileKind({ contentType: "application/msword", fileName: "a.doc" })).toBe("other");
    expect(isDocumentDeletable({ type: "proof_of_delivery" })).toBe(false);
    expect(isDocumentDeletable({ type: "inspection" })).toBe(true);
  });
});
