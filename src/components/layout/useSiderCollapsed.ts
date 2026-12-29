import { useState } from "react";

const STORAGE_KEY = "logistics_sider";

/** Menu trái mở app ra là thu gọn; người dùng đã mở rộng thì lần sau vẫn mở rộng. */
export const useSiderCollapsed = () => {
  const [collapsed, setCollapsed] = useState(() => {
    try { return window.localStorage.getItem(STORAGE_KEY) !== "open"; }
    catch { return true; }
  });
  const change = (next: boolean) => {
    setCollapsed(next);
    try { window.localStorage.setItem(STORAGE_KEY, next ? "collapsed" : "open"); } catch { /* trình duyệt có thể chặn lưu */ }
  };
  return [collapsed, change] as const;
};
