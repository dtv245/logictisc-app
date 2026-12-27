/** Cột của danh sách phiếu thu. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  PaymentAmountCell,
  PaymentCustomerCell,
  PaymentDateCell,
  PaymentInvoiceCell,
  PaymentReferenceCell,
} from "@/components/payments/PaymentCells";
import { PaymentStatusTag } from "@/components/payments/PaymentStatusTag";
import type { Payment } from "@/types/payments/payments.types";

export const paymentColumns = createCrudColumns<Payment>(
  "payments",
  [
    {
      dataIndex: "recordedAt",
      titleKey: "payments.columns.recordedAt",
      sorter: true,
      width: 170,
      render: (_, payment) => <PaymentDateCell payment={payment} />,
    },
    {
      dataIndex: "invoiceId",
      titleKey: "payments.columns.customer",
      render: (_, payment) => <PaymentCustomerCell payment={payment} />,
    },
    {
      dataIndex: "invoiceNumber",
      titleKey: "payments.columns.invoice",
      render: (_, payment) => <PaymentInvoiceCell payment={payment} />,
    },
    {
      dataIndex: "amountAmount",
      titleKey: "payments.columns.amount",
      numeric: true,
      render: (_, payment) => <PaymentAmountCell payment={payment} />,
    },
    {
      dataIndex: "referenceNumber",
      titleKey: "payments.columns.reference",
      sorter: true,
      render: (_, payment) => <PaymentReferenceCell payment={payment} />,
    },
    {
      dataIndex: "status",
      titleKey: "payments.columns.status",
      sorter: true,
      width: 150,
      render: (_, payment) => <PaymentStatusTag payment={payment} />,
    },
  ],
  { renderActions: null },
);
