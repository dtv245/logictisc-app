/** Danh sách khách hàng: bảng phân trang, tab theo trạng thái, ngăn xem nhanh. */
import { PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { CustomerCreateModal } from "@/components/customers/CustomerCreateModal";
import { CustomerQuickView } from "@/components/customers/CustomerQuickView";
import { customerColumns } from "@/components/customers/columns";
import type { Customer } from "@/types/customers/customer.types";

export const CustomerList = () => {
  const { t } = useTranslation();
  return (
    <ResourceListPage<Customer>
      columns={customerColumns}
      headerButtons={() => (
        <CustomerCreateModal
          trigger={(show) => (
            <Button icon={<PlusOutlined />} onClick={show} type="primary">{t("customers.create")}</Button>
          )}
        />
      )}
      quickView={(props) => <CustomerQuickView {...props} />}
      resource="customers"
    />
  );
};
