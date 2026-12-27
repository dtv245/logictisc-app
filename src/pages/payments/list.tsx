/** Phiếu thu đã ghi và tuổi nợ của khách. */
import { PlusOutlined } from "@ant-design/icons";
import { useTranslation } from "react-i18next";

import { ResourceListPage } from "@/components/crud/ResourceListPage";
import { PaymentAgingCard } from "@/components/payments/PaymentAgingCard";
import { PaymentQuickView } from "@/components/payments/PaymentQuickView";
import { paymentColumns } from "@/components/payments/columns";
import { LinkButton } from "@/components/ui/LinkButton";
import { routes } from "@/constants/routes";
import type { Payment } from "@/types/payments/payments.types";

export const PaymentList = () => {
  const { t } = useTranslation();
  return (
    <ResourceListPage<Payment>
      columns={paymentColumns}
      footer={<PaymentAgingCard />}
      headerButtons={() => (
        <LinkButton icon={<PlusOutlined />} to={routes.resources.payments.create} type="primary">{t("payments.record")}</LinkButton>
      )}
      quickView={(props) => <PaymentQuickView {...props} />}
      resource="payments"
    />
  );
};
