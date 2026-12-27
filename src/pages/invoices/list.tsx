/** Danh sách hóa đơn: ai còn nợ, quá hạn bao lâu, việc cần làm tiếp. */
import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import { useCan } from "@refinedev/core";
import { Button, Flex } from "antd";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { InvoiceQuickView } from "@/components/invoices/InvoiceQuickView";
import { InvoiceStats } from "@/components/invoices/InvoiceStats";
import { invoiceColumns } from "@/components/invoices/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import { useInvoiceExport } from "@/hooks/invoices/useInvoiceExport";
import type { Invoice } from "@/types/invoices/invoice.types";

const ListActions = () => {
  const { t } = useTranslation();
  const { exportInvoices, isExporting } = useInvoiceExport();
  const canCreate = useCan({ action: "create", resource: "invoices" }).data?.can === true && getResourceCapabilities("invoices").create;
  return (
    <Flex gap={8} wrap>
      <Button icon={<DownloadOutlined />} loading={isExporting} onClick={() => void exportInvoices()}>{t("invoices.export")}</Button>
      {canCreate ? (
        <LinkButton icon={<PlusOutlined />} to={routes.resources.invoices.create} type="primary">{t("invoices.create")}</LinkButton>
      ) : null}
    </Flex>
  );
};

export const InvoiceList = () => (
  <ResourceListPage<Invoice>
    columns={invoiceColumns}
    headerButtons={<ListActions />}
    quickView={(props) => <InvoiceQuickView {...props} />}
    resource="invoices"
    summary={<InvoiceStats />}
  />
);
