/** Màu của tám tông trạng thái, lấy từ token của antd nên chạy được cả chế độ sáng và tối. */
import type { GlobalToken } from "antd";

import type { StatusTone } from "@/types/status.types";

export interface StatusColors {
  text: string;
  background: string;
  border: string;
}

/** `darkAlgorithm` của antd đặt màu gốc của nền là đen. */
export const isDarkTheme = (token: GlobalToken): boolean => token.colorBgBase === "#000";

export const statusColors = (tone: StatusTone, token: GlobalToken): StatusColors => {
  switch (tone) {
    case "error":
      return { text: token.red7, background: token.red1, border: token.red3 };
    case "urgent":
      return { text: token.orange8, background: token.orange1, border: token.orange3 };
    case "warning":
      return { text: token.gold9, background: token.gold1, border: token.gold3 };
    case "processing":
      return { text: token.blue7, background: token.blue1, border: token.blue3 };
    case "moving":
      return { text: token.cyan8, background: token.cyan1, border: token.cyan3 };
    case "success":
      return { text: token.green8, background: token.green1, border: token.green3 };
    case "suggestion":
      // Tím bậc 7 trên nền tối không đủ tương phản.
      return { text: isDarkTheme(token) ? token.purple8 : token.purple7, background: token.purple1, border: token.purple3 };
    case "neutral":
      return isDarkTheme(token)
        ? { text: token.colorTextSecondary, background: token.colorFillQuaternary, border: token.colorBorder }
        : { text: "#595959", background: "#fafafa", border: token.colorBorder };
  }
};

/** Hai màu của biểu đồ có hai dãy số, theo thứ tự cố định. Không dùng màu dành cho trạng thái. */
export const chartColors = (token: GlobalToken): readonly [string, string] =>
  [token.blue6, isDarkTheme(token) ? token.orange6 : token.orange7];
