/** Cột của danh sách khách hàng. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import { CustomerContactCell, CustomerNameCell, CustomerTermsCell, CustomerTaxCell } from "@/components/customers/CustomerListCells";
import type { Customer } from "@/types/customers/customer.types";
import { customerStatusLabel } from "@/utils/customers/customerDisplay";

export const customerColumns = createCrudColumns<Customer>(
  "customers",
  [
    {
      dataIndex: "name",
      titleKey: "customers.columns.name",
      sorter: true,
      width: 280,
      render: (_, customer) => <CustomerNameCell customer={customer} />,
    },
    {
      dataIndex: "contactName",
      titleKey: "customers.columns.contact",
      width: 220,
      render: (_, customer) => <CustomerContactCell customer={customer} />,
    },
    {
      dataIndex: "email",
      titleKey: "customers.columns.tax",
      sorter: true,
      width: 240,
      render: (_, customer) => <CustomerTaxCell customer={customer} />,
    },
    {
      dataIndex: "paymentTermsDays",
      titleKey: "customers.columns.terms",
      width: 140,
      render: (_, customer) => <CustomerTermsCell customer={customer} />,
    },
    {
      dataIndex: "status",
      titleKey: "customers.columns.status",
      sorter: true,
      status: true,
      statusLabel: customerStatusLabel,
      width: 160,
    },
  ],
  { renderActions: null },
);
