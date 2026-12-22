import { Outlet } from "react-router-dom";

// Style dùng chung cho mọi màn /tms (danh sách lô, gợi ý duyệt, danh sách xe…).
// Trước đây TmsFlowLayout import file này; bỏ layout thì phải giữ import ở đây.
import "@/styles/tms-flow.scss";

/** Entry point for the `/tms` route group. */
export function TmsFlowRoot() {
  return <Outlet />;
}
