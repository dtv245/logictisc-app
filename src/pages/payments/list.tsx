/** Danh sách thanh toán; tạo và sửa đi qua màn lệnh riêng vì API thanh toán không nhận CRUD chung. */
import { CreateButton } from "@refinedev/antd";
import { useNavigate } from "react-router-dom";
import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { routes } from "@/constants/routes";
import type { Payment } from "@/types/payments/payments.types";
import { paymentColumns } from "@/components/payments/columns";

export const PaymentList = () => {
  const navigate = useNavigate();
  return (
    <ResourceListPage<Payment>
      columns={paymentColumns}
      resource="payments"
      onEdit={(id) => navigate(routes.resources.payments.edit.replace(":id", encodeURIComponent(String(id))))}
      headerButtons={() => <CreateButton resource="payments" />}
    />
  );
};
