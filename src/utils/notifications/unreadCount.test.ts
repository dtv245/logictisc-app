import { describe, expect, it } from "vitest";

import { unreadCountLabel } from "@/utils/notifications/unreadCount";

const items = (unread: number, read: number) => [
  ...Array.from({ length: unread }, () => ({ isRead: false })),
  ...Array.from({ length: read }, () => ({ isRead: true })),
];

describe("unread count", () => {
  it("is exact once a read item has been reached", () => {
    expect(unreadCountLabel(items(6, 14), 300)).toBe(6);
    expect(unreadCountLabel(items(3, 0), 3)).toBe(3);
  });

  it("says there may be more when everything loaded is unread", () => {
    expect(unreadCountLabel(items(20, 0), 21)).toBe("20+");
  });

  it("is zero for an empty or fully read list", () => {
    expect(unreadCountLabel([], 0)).toBe(0);
    expect(unreadCountLabel(items(0, 20), 300)).toBe(0);
  });
});
