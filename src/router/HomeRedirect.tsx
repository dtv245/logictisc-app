import { Navigate } from "react-router-dom";

import { ALL_NAV_ITEMS } from "@/components/layout/navVisibility";
import { useAllowedNavKeys } from "@/components/layout/useAllowedNavKeys";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { FullPageLoader } from "@/router/FullPageLoader";

/** Đưa người vừa đăng nhập tới mục đầu tiên trong menu mà họ được xem. */
export const HomeRedirect = () => {
  const { data: currentUser } = useCurrentUser();
  const allowedKeys = useAllowedNavKeys(currentUser);
  // Cài đặt mở cho mọi người, nên chưa có mục nào nghĩa là còn đang kiểm tra quyền.
  const home = ALL_NAV_ITEMS.find((item) => allowedKeys.has(item.key));

  return home ? <Navigate replace to={home.route} /> : <FullPageLoader />;
};
