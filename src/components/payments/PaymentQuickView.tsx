/** Ngăn xem một phiếu thu; phiếu đang chờ thì sửa ghi chú hoặc hủy được. */
import { useCan } from "@refinedev/core";
import { Button, Descriptions } from "antd";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { PaymentCancelModal } from "@/components/payments/PaymentCancelModal";
import { PaymentCustomerCell } from "@/components/payments/PaymentCells";
import { PaymentStatusTag } from "@/components/payments/PaymentStatusTag";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { recordPath, routes } from "@/constants/routes";
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useQuickViewRecord } from "@/hooks/crud/useQuickViewRecord";
import type { Payment } from "@/types/payments/payments.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { resolveAsyncState } from "@/utils/http/asyncStateModel";
import { billingAddressText } from "@/utils/payments/billingAddress";
import { isPaymentEditable } from "@/utils/payments/paymentMutability";

const PaymentInfo = ({ payment }: { payment: Payment }) => {
  const { t } = useTranslation();
  const { instantTime, money } = useCustomerFormat();
  const rows: [key: string, value: ReactNode][] = [
    ["customer", <PaymentCustomerCell key="customer" payment={payment} />],
    [
      "invoice",
      payment.invoiceNumber && (
        <Link to={recordPath(routes.resources.invoices.show, payment.invoiceId)}>{payment.invoiceNumber}</Link>
      ),
    ],
    ["amount", money(Number(payment.amountAmount), payment.amountCurrency)],
    ["recordedAt", instantTime(payment.recordedAt)],
    ["reference", payment.referenceNumber?.trim()],
    ["description", payment.description?.trim()],
    ["address", billingAddressText(payment)],
  ];
  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={rows.map(([key, children]) => ({ children: children || "—", key, label: t(`payments.info.${key}`) }))}
      size="small"
    />
  );
};

const PaymentActions = ({ payment }: { payment: Payment }) => {
  const { t } = useTranslation();
  const [isCancelling, setIsCancelling] = useState(false);
  const isOpen = isPaymentEditable(payment) && getResourceCapabilities("payments").edit;
  const canEdit = useCan({ action: "edit", resource: "payments" }).data?.can === true && isOpen;
  const canCancel = useCan({ action: "PAYMENT_CANCEL", resource: "payments" }).data?.can === true && isOpen;
  return (
    <>
      {canCancel ? <Button danger onClick={() => setIsCancelling(true)}>{t("payments.actions.cancel")}</Button> : null}
      {canEdit ? (
        <LinkButton to={recordPath(routes.resources.payments.edit, payment.id)} type="primary">{t("payments.actions.edit")}</LinkButton>
      ) : (
        <LinkButton to={recordPath(routes.resources.invoices.show, payment.invoiceId)}>{t("payments.actions.openInvoice")}</LinkButton>
      )}
      <PaymentCancelModal isOpen={isCancelling} onClose={() => setIsCancelling(false)} payment={payment} />
    </>
  );
};

interface PaymentQuickViewProps {
  /** Phiếu đang xem; bỏ trống là ngăn đóng. */
  id?: string;
  onClose: () => void;
}

export const PaymentQuickView = ({ id, onClose }: PaymentQuickViewProps) => {
  const { t } = useTranslation();
  const { isForbidden, query, record: payment } = useQuickViewRecord<Payment>("payments", id);
  return (
    <QuickViewDrawer
      footer={payment ? <PaymentActions payment={payment} /> : null}
      onClose={onClose}
      open={Boolean(id)}
      tag={payment ? <PaymentStatusTag payment={payment} /> : null}
      title={t("payments.title")}
    >
      {isForbidden ? (
        <ForbiddenState />
      ) : (
        <AsyncStateView
          errorDescription={query.error ? apiErrorText(query.error, t, t("crud.loadError")) : undefined}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
          state={resolveAsyncState<Payment>({
            data: payment,
            error: query.error,
            isEmpty: () => false,
            isLoading: query.isLoading,
          })}
        >
          {(loaded) => <PaymentInfo payment={loaded} />}
        </AsyncStateView>
      )}
    </QuickViewDrawer>
  );
};
