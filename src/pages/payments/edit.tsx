/** Sửa ghi chú của phiếu thu đang chờ đối chiếu. */
import { useOne } from "@refinedev/core";
import { Alert, Card, Skeleton } from "antd";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";

import { EntityFormFrame } from "@/components/crud/EntityFormPage";
import { PaymentAccess } from "@/components/payments/PaymentAccess";
import { PaymentNoteForm } from "@/components/payments/PaymentNoteForm";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { recordPath, routes } from "@/constants/routes";
import type { ApiError } from "@/types/api.types";
import type { Payment } from "@/types/payments/payments.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { isPaymentEditable } from "@/utils/payments/paymentMutability";

const PaymentEditor = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  const query = useOne<Payment, ApiError>({ errorNotification: false, id, queryOptions: { retry: false }, resource: "payments" });
  const payment = query.data?.data;
  if (query.error && !payment) {
    return (
      <QueryErrorState
        description={apiErrorText(query.error, t, t("crud.loadError"))}
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }
  if (!payment) return <Card><Skeleton active paragraph={{ rows: 4 }} /></Card>;
  if (isPaymentEditable(payment)) return <PaymentNoteForm payment={payment} />;
  return (
    <Alert
      action={<LinkButton size="small" to={recordPath(routes.resources.payments.show, id)}>{t("payments.edit.open")}</LinkButton>}
      description={t("payments.edit.lockedHint")}
      message={t("payments.edit.locked")}
      showIcon
      type="warning"
    />
  );
};

export const PaymentEdit = () => {
  const { t } = useTranslation();
  const { id = "" } = useParams();
  const detail = recordPath(routes.resources.payments.show, id);
  return (
    <EntityFormFrame
      backTo={detail}
      record={<Link key="record" to={detail}>{t("payments.edit.record")}</Link>}
      resource="payments"
      title={t("payments.edit.title")}
    >
      <PaymentAccess action="edit">
        <PaymentEditor id={id} />
      </PaymentAccess>
    </EntityFormFrame>
  );
};
