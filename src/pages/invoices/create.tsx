/** Lập hóa đơn nháp cho một đơn đã giao. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { EntityCreatePage } from "@/components/crud/EntityFormPage";
import { InvoiceForm } from "@/components/invoices/InvoiceForm";

export const InvoiceCreate = () => {
  const { t } = useTranslation();
  // Mở từ trang của một khách thì chọn sẵn khách đó.
  const customerId = useSearchParams()[0].get("customerId") ?? undefined;
  const initialValues = useMemo(() => ({ customerId }), [customerId]);
  return (
    <EntityCreatePage
      description={t("invoices.form.subtitle")}
      Form={InvoiceForm}
      initialValues={initialValues}
      resource="invoices"
      title={t("invoices.create")}
    />
  );
};
