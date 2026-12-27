/** Giờ hiện tại, nhích mỗi phút. Mọi nơi dùng chung một đồng hồ để bảng dài không tạo hàng chục bộ đếm. */
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let now = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;

const tick = () => {
  now = Date.now();
  listeners.forEach((notify) => notify());
};

const subscribe = (notify: () => void) => {
  if (listeners.size === 0) {
    now = Date.now();
    timer = setInterval(tick, 60_000);
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) clearInterval(timer);
  };
};

export const useMinuteClock = (): number => useSyncExternalStore(subscribe, () => now);
