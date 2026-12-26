import { describe, expect, it } from "vitest";

import { notificationEventType } from "@/config/notificationKinds";
import type { Notification, NotificationEventType } from "@/types/notifications/notifications.types";
import { addToAlertGroups, type AlertGroup } from "@/utils/notifications/alertGroups";

const notice = (id: string, eventType: NotificationEventType): Notification => ({
  id, eventType, title: id, message: "", isRead: false, createdDate: "2026-12-25T08:00:00Z",
});
const MINUTE = 60_000;

describe("alert groups", () => {
  it("merges the same type within ten minutes and keeps other types apart", () => {
    const groups = new Map<NotificationEventType, AlertGroup>();
    const add = (arrivals: Notification[], now: number) =>
      addToAlertGroups(groups, arrivals, notificationEventType, now).map(({ type, items }) => [type, items.map(({ id }) => id)]);

    // Danh sách từ backend: mới nhất trước.
    expect(add([notice("c", "LOAD_OVERDUE"), notice("b", "LOAD_EXCEPTION"), notice("a", "LOAD_OVERDUE")], 0)).toEqual([
      ["LOAD_OVERDUE", ["c", "a"]],
      ["LOAD_EXCEPTION", ["b"]],
    ]);
    expect(add([notice("d", "LOAD_OVERDUE")], 9 * MINUTE)).toEqual([["LOAD_OVERDUE", ["d", "c", "a"]]]);
    // Tính từ tin đầu của nhóm, nên quá 10 phút thì mở nhóm mới.
    expect(add([notice("e", "LOAD_OVERDUE")], 10 * MINUTE)).toEqual([["LOAD_OVERDUE", ["e"]]]);
    expect(add([], 11 * MINUTE)).toEqual([]);
  });
});
