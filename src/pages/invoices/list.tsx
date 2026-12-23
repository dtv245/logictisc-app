/** Hiển thị danh sách hóa đơn bằng Refine useTable; tạo mới bằng popup, sửa ở trang có form riêng. */
import { CreateButton } from "@refinedev/antd";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { InvoiceCreateModal } from "@/components/invoices/InvoiceCreateModal";
import { invoiceColumns } from "@/components/invoices/columns";
import { routes } from "@/constants/routes";
import type { Invoice } from "@/types/invoices/invoice.types";

export const InvoiceList = () => {
  const navigate = useNavigate();
  const openEditPage = useCallback(
    (id: string | number) =>
      navigate(routes.resources.invoices.edit.replace(":id", encodeURIComponent(String(id)))),
    [navigate],
  );

  return (
    <ResourceListPage<Invoice>
      columns={invoiceColumns}
      resource="invoices"
      onEdit={openEditPage}
      headerButtons={() => (
        <InvoiceCreateModal
          trigger={(show) => (
            <CreateButton
              onClick={(e) => {
                e.preventDefault();
                show();
              }}
            />
          )}
        />
      )}
    />
  );
};
