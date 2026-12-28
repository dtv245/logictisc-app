/** Chặn các form phiếu thu cho tới khi lệnh đã mở, tài khoản có quyền và gắn với nhân viên. */
import { useCan } from "@refinedev/core";
import { Alert, Skeleton } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PAYMENT_COMMANDS_RUNTIME_VERIFIED } from "@/api/payments/paymentCommands";
import { ForbiddenState } from "@/components/ui/ErrorStates";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";

interface PaymentAccessProps {
  action: "create" | "edit" | "PAYMENT_CANCEL";
  children: ReactNode;
  runtimeVerified?: boolean;
}

export const PaymentAccess = ({ action, children, runtimeVerified = PAYMENT_COMMANDS_RUNTIME_VERIFIED }: PaymentAccessProps) => {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const access = useCan({ action, resource: "payments" });
  if (!runtimeVerified) return <Alert message={t("contractAlignment.runtimePending")} showIcon type="warning" />;
  if (access.isLoading || user.isLoading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (access.data?.can !== true || !user.data?.tenantKey) return <ForbiddenState />;
  if (!user.data.employeeId) return <Alert message={t("contractAlignment.employeeRequired")} showIcon type="warning" />;
  return <>{children}</>;
};
