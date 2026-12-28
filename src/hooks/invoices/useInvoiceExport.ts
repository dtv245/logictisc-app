/** Xuất ra Excel mọi hóa đơn khớp bộ lọc đang chọn, không chỉ trang đang xem. */
import { useDataProvider, useNotification, useParsed } from "@refinedev/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { Invoice } from "@/types/invoices/invoice.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { invoiceStatusLabel } from "@/utils/invoices/invoiceStatus";
import { downloadXlsx } from "@/utils/export/xlsx";

const PAGE_SIZE = 100;
const COLUMNS = ["number", "customer", "sentAt", "dueDate", "subtotal", "tax", "total", "currency", "status"] as const;

export const useInvoiceExport = () => {
  const { i18n, t } = useTranslation();
  const { open } = useNotification();
  const { getList } = useDataProvider()();
  const { params } = useParsed();
  const [isExporting, setIsExporting] = useState(false);

  const exportInvoices = async () => {
    setIsExporting(true);
    try {
      const invoices: Invoice[] = [];
      for (let current = 1; ; current += 1) {
        const page = await getList<Invoice>({
          filters: params?.filters,
          pagination: { current, pageSize: PAGE_SIZE },
          resource: "invoices",
          sorters: params?.sorters,
        });
        invoices.push(...page.data);
        if (page.data.length === 0 || invoices.length >= page.total) break;
      }
      const locale = toIntlLocale(i18n.language);
      downloadXlsx("hoa-don.xlsx", [{
        name: t("invoices.exportName"),
        rows: [
          COLUMNS.map((column) => t(`invoices.columns.${column}`)),
          ...invoices.map((invoice) => [
            invoice.number,
            invoice.customerName ?? "",
            invoice.sentAt ? formatDateTime(invoice.sentAt, { locale }) : t("invoices.notSent"),
            invoice.dueDate ? formatDateOnly(invoice.dueDate, { locale }) : t("invoices.noDueDate"),
            invoice.subtotalAmount ?? null,
            invoice.taxTotalAmount ?? null,
            invoice.totalAmount ?? null,
            invoice.totalCurrency ?? "",
            invoiceStatusLabel(invoice.status, t),
          ]),
        ],
      }]);
    } catch (error) {
      open?.({ message: apiErrorText(error, t, t("invoices.exportFailed")), type: "error" });
    } finally {
      setIsExporting(false);
    }
  };

  return { exportInvoices, isExporting };
};
