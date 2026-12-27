/**
 * Việc tài xế đã bấm mà văn phòng chưa nhận, giữ trên điện thoại để đóng trình duyệt vẫn còn.
 * Ảnh quá nặng cho localStorage nên việc có ảnh chỉ sống khi trang còn mở.
 */
import type { DriverAction } from "@/types/driver-trip/driverTrip.types";

const storageKey = (token: string) => `driver-trip:${token}`;

export const hasPhotos = (action: DriverAction): boolean => "photos" in action && action.photos.length > 0;

const isAction = (value: unknown): value is DriverAction =>
  typeof value === "object" && value !== null && "type" in value && "at" in value;

export const readOutbox = (token: string): DriverAction[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(token)) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isAction) : [];
  } catch {
    // Bộ nhớ bị chặn hoặc hỏng: coi như chưa có gì chờ gửi.
    return [];
  }
};

export const writeOutbox = (token: string, actions: readonly DriverAction[]): void => {
  const light = actions.filter((action) => !hasPhotos(action));
  try {
    if (light.length > 0) localStorage.setItem(storageKey(token), JSON.stringify(light));
    else localStorage.removeItem(storageKey(token));
  } catch {
    // Không ghi được thì việc vẫn nằm trong trang đang mở và vẫn được gửi.
  }
};
