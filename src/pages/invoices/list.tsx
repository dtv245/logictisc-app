/** Danh sách hóa đơn: ai còn nợ, quá hạn bao lâu, việc cần làm tiếp. */
import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { InvoiceQuickView } from "@/components/invoices/InvoiceQuickView";
import { InvoiceStats } from "@/components/invoices/InvoiceStats";
import { invoiceColumns } from "@/components/invoices/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { useInvoiceExport } from "@/hooks/invoices/useInvoiceExport";
import type { Invoice } from "@/types/invoices/invoice.types";

const ExportButton = () => {
  const { t } = useTranslation();
  const { exportInvoices, isExporting } = useInvoiceExport();
  return (
    <Button icon={<DownloadOutlined />} loading={isExporting} onClick={() => void exportInvoices()}>{t("invoices.export")}</Button>
  );
};

export const InvoiceList = () => {
  const { t } = useTranslation();
  return (
    <ResourceListPage<Invoice>
      columns={invoiceColumns}
      extraButtons={<ExportButton />}
      headerButtons={() => (
        <LinkButton icon={<PlusOutlined />} to={routes.resources.invoices.create} type="primary">{t("invoices.create")}</LinkButton>
      )}
      quickView={(props) => <InvoiceQuickView {...props} />}
      resource="invoices"
      summary={<InvoiceStats />}
    />
  );
};
