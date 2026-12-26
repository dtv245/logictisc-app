/** Mức, loại và màn xử lý lấy từ dữ liệu backend, không đoán theo câu chữ. */
import { parseTableParams } from "@refinedev/core";
import { describe, expect, it } from "vitest";

import { ALL_NAV_ITEMS } from "@/components/layout/navVisibility";
import {
  NOTIFICATION_KINDS,
  NOTIFICATION_SEVERITIES,
  notificationEventType,
  notificationSeverity,
} from "@/config/notificationKinds";
import { enMessages, jaMessages, viMessages } from "@/locales";
import type { Notification, NotificationEventType } from "@/types/notifications/notifications.types";

const notice = (overrides: Partial<Notification> = {}): Notification => ({
  id: "n-1",
  title: "Lô hàng quá hạn giao",
  message: "Lô 1021 (Gạo xuất khẩu, khách Gia Hưng): hẹn giao 15:00 24/12/2026, chưa ghi nhận đã giao.",
  isRead: false,
  createdDate: "2026-12-24T08:00:00Z",
  ...overrides,
});
const hrefOf = (type: NotificationEventType, overrides?: Partial<Notification>) =>
  NOTIFICATION_KINDS[type].target?.href(notice(overrides));

describe("notification kinds", () => {
  it("uses the severity and event type sent by the backend, whatever the text says", () => {
    const urgentWords = notice({ title: "Khẩn cấp: xe hỏng, tai nạn", severity: "INFO", eventType: "GENERAL" });
    expect(notificationSeverity(urgentWords)).toBe("INFO");
    expect(notificationEventType(urgentWords)).toBe("GENERAL");
    expect(notificationSeverity(notice({ severity: "CRITICAL" }))).toBe("CRITICAL");
  });

  it.each([undefined, "", "NEW_VALUE", "toString"])("treats %s as information of the general kind", (value) => {
    expect(notificationSeverity(notice({ severity: value }))).toBe("INFO");
    expect(notificationEventType(notice({ eventType: value }))).toBe("GENERAL");
  });

  it("opens dispatch on the load named in the message", () => {
    expect(hrefOf("LOAD_OVERDUE")).toBe("/tms/dispatch?filter=at-risk&q=1021");
    expect(hrefOf("LOAD_DELIVERY_RISK")).toBe("/tms/dispatch?filter=at-risk&q=1021");
    expect(hrefOf("LOAD_EXCEPTION")).toBe("/tms/dispatch?q=1021");
  });

  it("opens the plain queue when the message has no load number", () => {
    expect(hrefOf("LOAD_OVERDUE", { message: "Còn 2 đơn chưa giao" })).toBe("/tms/dispatch?filter=at-risk");
    expect(hrefOf("LOAD_EXCEPTION", { message: "Còn 2 đơn chưa giao" })).toBe("/tms/dispatch");
  });

  it("opens the invoice list on its draft tab", () => {
    const [path, query] = hrefOf("INVOICE_DRAFT_PENDING")!.split("?");
    expect(path).toBe("/invoices");
    expect(parseTableParams(`?${query}`).parsedFilters).toEqual([{ field: "status", operator: "eq", value: "DRAFT" }]);
  });

  it("links every target to a real menu entry, so its permission is checked", () => {
    const navKeys = ALL_NAV_ITEMS.map((item) => item.key);
    for (const { target } of Object.values(NOTIFICATION_KINDS)) {
      if (target) expect(navKeys).toContain(target.navKey);
    }
  });

  it.each([["vi", viMessages], ["en", enMessages], ["ja", jaMessages]])("has %s text for every level and kind", (_, messages) => {
    const { center } = messages.notifications;
    for (const severity of NOTIFICATION_SEVERITIES) {
      expect(center.severities[severity]).toBeTruthy();
      expect(center.severityGuide[severity]).toBeTruthy();
    }
    for (const type of Object.keys(NOTIFICATION_KINDS)) {
      expect(center.kinds[type as NotificationEventType]).toBeTruthy();
    }
  });
});
