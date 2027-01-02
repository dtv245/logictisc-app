import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";

import { appI18nResources } from "@/locales";
import {
  crudSuccessNotification,
  extractRecordLabel,
  isVersionConflictError,
} from "@/utils/forms/crudNotifications";

const i18n = createInstance();
void i18n.init({
  initAsync: false,
  interpolation: { escapeValue: false },
  lng: "vi",
  resources: appI18nResources,
});

describe("crudNotifications (L-13)", () => {
  it("builds a single-sentence Vietnamese success notification with action and record label", () => {
    const t = i18n.getFixedT("vi");
    const truck = crudSuccessNotification({
      action: "create",
      record: { licensePlate: "51C-123.45" },
      resource: "trucks",
      t,
    });
    expect(truck.message).toBe("Đã thêm xe 51C-123.45");
    expect(truck.description).toBeUndefined();

    const customer = crudSuccessNotification({
      action: "update",
      record: { name: "Công ty Minh Long" },
      resource: "customers",
      t,
    });
    expect(customer.message).toBe("Đã cập nhật khách hàng Công ty Minh Long");
    expect(customer.description).toBeUndefined();

    const unnamed = crudSuccessNotification({
      action: "create",
      resource: "trips",
      t,
    });
    expect(unnamed.message).toBe("Đã thêm chuyến xe");
    expect(unnamed.description).toBeUndefined();
  });

  it("localizes single-sentence success notifications in en and ja", () => {
    expect(
      crudSuccessNotification({
        action: "create",
        record: { licensePlate: "51C-123.45" },
        resource: "trucks",
        t: i18n.getFixedT("en"),
      }).message,
    ).toBe("Added truck 51C-123.45");

    expect(
      crudSuccessNotification({
        action: "update",
        record: { number: "LD-001" },
        resource: "loads",
        t: i18n.getFixedT("ja"),
      }).message,
    ).toBe("貨物「LD-001」を更新しました");
  });

  it("extracts resource-specific labels and detects version conflicts", () => {
    expect(extractRecordLabel("drivers", { firstName: "Nguyễn Văn", lastName: "Hùng" })).toBe("Nguyễn Văn Hùng");
    expect(extractRecordLabel("invoices", { invoiceNumber: "INV-2026-01" })).toBe("INV-2026-01");
    expect(isVersionConflictError({ code: "VERSION_CONFLICT", statusCode: 409 })).toBe(true);
    expect(isVersionConflictError({ code: "CONCURRENT_MODIFICATION_CONFLICT", statusCode: 409 })).toBe(true);
    expect(isVersionConflictError({ code: "DUPLICATE_CODE", statusCode: 409 })).toBe(false);
    expect(isVersionConflictError({ code: "VERSION_CONFLICT", statusCode: 400 })).toBe(false);
  });
});
