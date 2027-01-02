/** Cột của danh sách hóa đơn (8 cột, gộp tiền trước thuế và thuế thành ô hai dòng). */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  InvoiceActionCell,
  InvoiceAmountCell,
  InvoiceCustomerCell,
  InvoiceDueCell,
  InvoiceNumberCell,
  InvoiceSentCell,
  InvoiceSubtotalCell,
} from "@/components/invoices/InvoiceListCells";
import { InvoiceStatusTags } from "@/components/invoices/InvoiceStatusTags";
import type { Invoice } from "@/types/invoices/invoice.types";

export const invoiceColumns = createCrudColumns<Invoice>(
  "invoices",
  [
    {
      dataIndex: "number",
      titleKey: "invoices.columns.number",
      sorter: true,
      render: (_, invoice) => <InvoiceNumberCell invoice={invoice} />,
    },
    {
      dataIndex: "customerName",
      titleKey: "invoices.columns.customer",
      render: (_, invoice) => <InvoiceCustomerCell invoice={invoice} />,
    },
    {
      dataIndex: "sentAt",
      titleKey: "invoices.columns.sentAt",
      render: (_, invoice) => <InvoiceSentCell invoice={invoice} />,
    },
    {
      dataIndex: "dueDate",
      titleKey: "invoices.columns.dueDate",
      sorter: true,
      render: (_, invoice) => <InvoiceDueCell invoice={invoice} />,
    },
    {
      dataIndex: "subtotalAmount",
      titleKey: "invoices.columns.subtotal",
      numeric: true,
      render: (_, invoice) => <InvoiceSubtotalCell invoice={invoice} />,
    },
    {
      dataIndex: "totalAmount",
      titleKey: "invoices.columns.total",
      numeric: true,
      render: (_, { totalAmount, totalCurrency }) => <InvoiceAmountCell amount={totalAmount} currency={totalCurrency} />,
    },
    {
      dataIndex: "status",
      titleKey: "invoices.columns.status",
      sorter: true,
      width: 170,
      render: (_, invoice) => <InvoiceStatusTags invoice={invoice} />,
    },
  ],
  { actionsWidth: 120, renderActions: (invoice) => <InvoiceActionCell invoice={invoice} /> },
);
