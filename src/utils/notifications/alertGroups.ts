import type { Notification, NotificationEventType } from "@/types/notifications/notifications.types";

/** Các tin cùng loại đến trong khoảng này gộp thành một thông báo nổi. */
const GROUP_WINDOW_MS = 10 * 60 * 1000;

export interface AlertGroup {
  type: NotificationEventType;
  openedAt: number;
  /** Mới nhất trước. */
  items: Notification[];
}

/** Thêm tin mới vào nhóm cùng loại còn trong hạn, hết hạn thì mở nhóm mới. Trả về các nhóm vừa đổi. */
export const addToAlertGroups = (
  groups: Map<NotificationEventType, AlertGroup>,
  arrivals: readonly Notification[],
  typeOf: (notification: Notification) => NotificationEventType,
  now: number,
): AlertGroup[] => {
  const changed = new Set<NotificationEventType>();
  // Danh sách đến theo thứ tự mới nhất trước, nên thêm từ cũ tới mới.
  for (const notification of [...arrivals].reverse()) {
    const type = typeOf(notification);
    const current = groups.get(type);
    const open = current && now - current.openedAt < GROUP_WINDOW_MS;
    groups.set(type, {
      type,
      openedAt: open ? current.openedAt : now,
      items: [notification, ...(open ? current.items : [])],
    });
    changed.add(type);
  }
  return [...changed].flatMap((type) => groups.get(type) ?? []);
};
