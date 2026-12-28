import type { KeyboardEvent } from "react";

/** Enter trong ô nhập chỉ xác nhận ô đó. Muốn lưu thì bấm nút Lưu, hoặc Tab tới nút rồi Enter. */
export const preventEnterSubmit = (event: KeyboardEvent<HTMLFormElement>) => {
  if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
};
