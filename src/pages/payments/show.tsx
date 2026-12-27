/** Phiếu thu không có trang riêng: địa chỉ cũ mở danh sách kèm ngăn xem của phiếu đó. */
import { Navigate, useParams } from "react-router-dom";

import { routes } from "@/constants/routes";

export const PaymentShow = () => {
  const { id = "" } = useParams();
  return <Navigate replace to={`${routes.resources.payments.list}?view=${encodeURIComponent(id)}`} />;
};
