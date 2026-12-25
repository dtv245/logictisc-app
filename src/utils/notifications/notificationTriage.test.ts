import { describe, expect, it } from "vitest";
import type { TmsApproval, TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import {
  summarizeTriagedNotifications,
  triageNotification,
} from "@/utils/notifications/notificationTriage";
import type {
  NotificationRecord,
} from "@/types/notifications/notificationTriage.types";

const note = (title: string, message = "", extra: Partial<NotificationRecord> = {}): NotificationRecord => ({
  id: `n-${title}`,
  title,
  message,
  isRead: false,
  createdDate: "2026-12-16T00:00:00Z",
  ...extra,
});

const shipment = (over: Partial<TmsShipmentView>): TmsShipmentView =>
  ({
    id: "load-1",
    number: 101,
    name: "Lô 101",
    customerName: "Công ty An Phát",
    rawStatus: "DISPATCHED",
    status: "in_transit",
    risk: "none",
    originCity: "Hà Nội",
    destinationCity: "Hải Phòng",
    originAddress: "",
    destinationAddress: "",
    distance: 0,
    ...over,
  }) as TmsShipmentView;

const empty = { shipments: [], approvals: [] };

describe("notificationTriage — TEST-02 chốt mức độ và nhóm hiện tại", () => {
  it.each([
    ["Lô hàng #1234 bị trễ hạn giao", "Xe kẹt tại cửa khẩu"],
    ["Shipment 5678 delayed", "Truck breakdown on highway"],
    ["Lô hàng chưa được phân công xe", ""],
    ["AI đề xuất điều phối mới", "Cần duyệt đề xuất"],
    ["Hóa đơn quá hạn thanh toán", "Invoice overdue"],
    ["Quyết toán tài xế cần duyệt", ""],
    ["Tài liệu POD đã tải lên", ""],
    ["Xe mất tín hiệu GPS", ""],
    ["Thông báo hệ thống", "Bảo trì định kỳ"],
  ])("'%s'", (title, message) => {
    const result = triageNotification(note(title, message), empty);
    expect({ severity: result.severity, category: result.category }).toMatchSnapshot();
  });

  it("đếm theo mức độ và chưa đọc", () => {
    const items = [
      triageNotification(note("Lô hàng #1 bị trễ hạn"), empty),
      triageNotification(note("Thông báo hệ thống", "", { isRead: true }), empty),
    ];
    const counts = summarizeTriagedNotifications(items);
    expect(counts.all).toBe(2);
    expect(counts.unread).toBe(1);
  });
});

describe("notificationTriage — không đoán lô hàng / đề xuất khi thông báo không chỉ rõ", () => {
  const shipments = [
    shipment({ id: "a", number: 11, name: "Lô 11", customerName: "Khách A", risk: "delayed" }),
    shipment({ id: "b", number: 22, name: "Lô 22", customerName: "Khách B", risk: "at_risk" }),
  ];
  const approvals = [{ id: "ap-1", load: { id: "a" } }] as unknown as TmsApproval[];

  it("gắn đúng lô khi có loadId", () => {
    const result = triageNotification(note("Cảnh báo", "", { loadId: "b" }), { shipments, approvals });
    expect(result.linkedShipment?.id).toBe("b");
  });

  it("gắn đúng lô khi câu có mã lô", () => {
    const result = triageNotification(note("Lô hàng #22 bị trễ hạn"), { shipments, approvals });
    expect(result.linkedShipment?.id).toBe("b");
  });

  it("không gắn lô bất kỳ khi thông báo không nêu lô", () => {
    const result = triageNotification(note("Có lô hàng bị trễ hạn giao"), { shipments, approvals });
    expect(result.linkedShipment).toBeUndefined();
  });

  it("không gắn đề xuất AI bất kỳ khi không xác định được lô", () => {
    const result = triageNotification(note("AI đề xuất điều phối mới"), { shipments, approvals });
    expect(result.linkedApproval).toBeUndefined();
  });
});
