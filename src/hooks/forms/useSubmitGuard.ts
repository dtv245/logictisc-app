import { useCallback, useRef } from "react";

/** Bỏ qua lần gửi thứ hai khi lần đầu chưa xong. Lỗi vẫn mở lại để người dùng gửi lại được. */
export const useSubmitGuard = () => {
  const sending = useRef(false);
  return useCallback(async (send: () => unknown) => {
    if (sending.current) return;
    sending.current = true;
    try {
      await send();
    } finally {
      sending.current = false;
    }
  }, []);
};
