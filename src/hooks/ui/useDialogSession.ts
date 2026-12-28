/**
 * Giữ nội dung cuối trong lúc cửa sổ đang đóng, và cho mỗi lần mở một `id` mới để dùng làm
 * `key`: form và lỗi của lần trước không còn sót lại.
 */
import { useState } from "react";

export const useDialogSession = <TContent,>(current: TContent | undefined) => {
  const [session, setSession] = useState({ id: 0, shown: current });
  if (current !== undefined && current !== session.shown) setSession({ id: session.id + 1, shown: current });
  return session;
};
