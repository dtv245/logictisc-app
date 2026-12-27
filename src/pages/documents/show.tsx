/** Tài liệu không có trang riêng: địa chỉ cũ mở danh sách kèm ngăn xem của tài liệu đó. */
import { Navigate, useParams } from "react-router-dom";

import { routes } from "@/constants/routes";

export const DocumentShow = () => {
  const { id = "" } = useParams();
  return <Navigate replace to={`${routes.resources.documents.list}?view=${encodeURIComponent(id)}`} />;
};
