/** Nhãn bước của hóa đơn, thêm nhãn đỏ khi quá hạn trả. */
import { Flex } from "antd";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import type { Invoice } from "@/types/invoices/invoice.types";
import { invoiceOverdueDays, invoiceStatusLabel } from "@/utils/invoices/invoiceStatus";
import { statusTone } from "@/utils/status/statusTone";

export const InvoiceStatusTags = ({ invoice }: { invoice: Invoice }) => {
  const { t } = useTranslation();
  const overdueDays = invoiceOverdueDays(invoice, dayjs().format("YYYY-MM-DD"));
  return (
    <Flex gap={4} wrap>
      <StatusTag label={invoiceStatusLabel(invoice.status, t)} tone={statusTone(invoice.status, "invoices")} />
      {overdueDays > 0 ? <StatusTag label={t("invoices.overdue", { count: overdueDays })} tone="error" /> : null}
    </Flex>
  );
};
