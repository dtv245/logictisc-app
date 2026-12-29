import { createContext } from "react";

/** Chỗ trống trên thanh đầu trang để `PageHeader` đặt tên trang, tab và nút của trang vào. */
export interface PageBar {
  /** Nút của trang, ở mép phải. */
  actions: HTMLElement | null;
  /** Tên trang và tab, ở mép trái. */
  heading: HTMLElement | null;
  /** Thanh hẹp chỉ đủ chỗ cho tên trang và một nút chính. */
  narrow: boolean;
  /** Vùng nội dung lấy tên từ tiêu đề trang. */
  setTitleId: (id: string | undefined) => void;
}

/** Trang vẽ ngoài khung app (kiểm thử, trang in) thì không có thanh. */
export const PageBarContext = createContext<PageBar | undefined>(undefined);
