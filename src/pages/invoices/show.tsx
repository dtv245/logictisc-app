/** Hóa đơn không có trang riêng: địa chỉ cũ mở danh sách kèm ngăn xem của hóa đơn đó. */
import { Navigate, useParams } from "react-router-dom";

import { routes } from "@/constants/routes";

export const InvoiceShow = () => {
  const { id = "" } = useParams();
  return <Navigate replace to={`${routes.resources.invoices.list}?view=${encodeURIComponent(id)}`} />;
};
