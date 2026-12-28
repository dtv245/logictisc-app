/** Sửa hóa đơn nháp nhập tay. Backend không nhận sửa hóa đơn đã phát hành hoặc lập từ bảng cước. */
import { Alert } from "antd";
import { useTranslation } from "react-i18next";

import { EntityEditPage } from "@/components/crud/EntityFormPage";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { recordPath, routes } from "@/constants/routes";
import { isLegacyDraftInvoice } from "@/utils/invoices/invoiceMutability";

const invoiceNumber = ({ number }: Record<string, unknown>) => String(number ?? "");

export const InvoiceEdit = () => {
  const { t } = useTranslation();
  // URL sửa vẫn mở được trực tiếp nên chặn ngay ở đây.
  const lockedOf = (invoice: Record<string, unknown>) =>
    isLegacyDraftInvoice(invoice) ? null : (
      <Alert
        action={
          <LinkButton size="small" to={recordPath(routes.resources.invoices.show, String(invoice.id))}>
            {t("invoices.form.lockedOpen")}
          </LinkButton>
        }
        description={t("invoices.form.lockedHint")}
        message={t("invoices.form.locked")}
        showIcon
        type="warning"
      />
    );
  return (
    <EntityEditPage
      Form={InvoiceForm}
      lockedOf={lockedOf}
      nameOf={invoiceNumber}
      resource="invoices"
      titleOf={(number) => t("invoices.form.editTitle", { number })}
    />
  );
};
