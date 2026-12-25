/** Giờ của thông báo theo cách người đọc: "4 phút trước", "13:02", "hôm qua 08:00", "21/12". */

const MINUTE_MS = 60_000;

const startOfDay = (value: Date): number =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();

/** Số ngày lịch giữa hai thời điểm; làm tròn để ngày đổi giờ mùa hè không lệch. */
const calendarDaysBetween = (from: Date, to: Date): number =>
  Math.round((startOfDay(to) - startOfDay(from)) / (24 * 60 * MINUTE_MS));

export const isToday = (value: string, now: Date): boolean =>
  calendarDaysBetween(new Date(value), now) <= 0;

export const formatNotificationTime = (value: string, now: Date, locale: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);
  // Đồng hồ máy người dùng có thể chậm hơn máy chủ.
  const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / MINUTE_MS));
  const days = calendarDaysBetween(date, now);

  if (minutes < 60) return relative.format(-minutes, "minute").toLocaleLowerCase(locale);
  if (days <= 0) return time;
  if (days === 1) return `${relative.format(-1, "day").toLocaleLowerCase(locale)} ${time}`;
  const day = new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  }).format(date);
  // Trình duyệt viết "21-12" cho tiếng Việt khi không có năm; phần còn lại của app dùng gạch chéo.
  return day.replaceAll("-", "/");
};
