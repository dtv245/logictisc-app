/** Nhãn bước của phiếu thu. */
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import type { Payment } from "@/types/payments/payments.types";
import { paymentStep, paymentStepTone } from "@/utils/payments/paymentStatus";

export const PaymentStatusTag = ({ payment }: { payment: Payment }) => {
  const { t } = useTranslation();
  return <StatusTag label={t(`payments.steps.${paymentStep(payment)}`)} tone={paymentStepTone(payment)} />;
};
