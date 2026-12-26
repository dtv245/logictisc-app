/**
 * Số chưa đọc để hiện ra. API không trả tổng số chưa đọc, chỉ có lệnh đánh dấu đọc hết, nên tin
 * chưa đọc luôn là những tin mới nhất: đếm trên phần đã tải là đủ, trừ khi cả phần đó đều chưa đọc.
 */
export const unreadCountLabel = (
  items: readonly { isRead: boolean }[],
  total: number,
): number | string => {
  const unread = items.filter((item) => !item.isRead).length;
  return unread > 0 && unread === items.length && total > items.length ? `${unread}+` : unread;
};
