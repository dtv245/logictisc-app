/** Ghi phiếu thu. Mở từ một hóa đơn thì chọn sẵn hóa đơn đó. */
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { EntityFormFrame } from "@/components/crud/EntityFormPage";
import { PaymentAccess } from "@/components/payments/PaymentAccess";
import { PaymentForm } from "@/components/payments/PaymentForm";
import { routes } from "@/constants/routes";

export const PaymentCreate = () => {
  const { t } = useTranslation();
  const invoiceId = useSearchParams()[0].get("invoiceId") ?? undefined;
  return (
    <EntityFormFrame
      backTo={routes.resources.payments.list}
      description={t("payments.form.subtitle")}
      resource="payments"
      title={t("payments.recordTitle")}
    >
      <PaymentAccess action="create">
        <PaymentForm initialInvoiceId={invoiceId} />
      </PaymentAccess>
    </EntityFormFrame>
  );
};
