/** Các lần chi trả cho một tài xế và việc làm tiếp: hẹn trả, gửi lệnh, hẹn trả lại khi lỗi. */
import { Flex, List, Skeleton, Typography } from "antd";
import { useCan, useCustom } from "@refinedev/core";
import { useTranslation } from "react-i18next";

import { payrollApi, payrollKeys } from "@/api/payroll/payroll.api";
import { SchedulePayrollPaymentModal } from "@/components/payroll/SchedulePayrollPaymentModal";
import { CommandError } from "@/components/ui/CommandError";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { StatusTag } from "@/components/ui/StatusTag";
import { RAW_RESPONSE_META } from "@/constants/api";
import { usePayrollPaymentActions } from "@/hooks/payroll/usePayrollPaymentActions";
import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { ApiHttpError } from "@/lib/httpError";
import type { PayrollItem, PayrollPayment, PayrollRun } from "@/types/payroll/payroll.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { maskPaymentReference } from "@/utils/payroll/paymentDisplay";
import { payrollReasonText } from "@/utils/payroll/payrollReason";
import { resolveApiErrorMessage } from "@/utils/http/errorMessages";
import { statusTone } from "@/utils/status/statusTone";

export const PayrollPayments = ({ item, run }: { item: PayrollItem; run: PayrollRun }) => {
  const { t } = useTranslation();
  const { money, time } = usePayrollText();
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "payroll", action: "PAYROLL_VIEW" });
  const { data, error, isError, isFetching, isLoading, isSuccess, refetch } = useCustom<PayrollPayment[], ApiHttpError>({
    errorNotification: false,
    meta: RAW_RESPONSE_META,
    method: "get",
    queryOptions: { enabled: Boolean(tenant?.tenantKey && access.data?.can), queryKey: payrollKeys.payments(tenant?.tenantKey, item.id) },
    url: payrollApi.payments(item.id),
  });
  const attempts = data?.data ?? [];
  const actions = usePayrollPaymentActions(run, item, isSuccess ? attempts : undefined);
  const text = (key: string, values?: Record<string, unknown>) => t(`payrollRuns.pay.${key}`, values);
  const named = (group: string, value: string) => text(`${group}.${value}`, { defaultValue: value });

  /** Mã đã có câu giải thích thì dùng câu đó, không thì giữ lời ngân hàng báo. */
  const failureText = ({ failureCode, failureMessage }: PayrollPayment) =>
    (failureCode && resolveApiErrorMessage(failureCode, {}, "", t)) || failureMessage || (failureCode ? payrollReasonText(failureCode, t) : null);

  return (
    <section aria-label={text("title")}>
      <Flex align="center" gap={8} justify="space-between" wrap>
        <Typography.Text strong>{text("title")}</Typography.Text>
        <SchedulePayrollPaymentModal actions={actions} item={item} retry={attempts.some(({ status }) => status === "FAILED")} />
      </Flex>
      <CommandError error={actions.error} />
      {isError ? (
        <QueryErrorState description={apiErrorText(error, t, t("crud.loadError"))} onRetry={() => void refetch()} retrying={isFetching} />
      ) : isLoading ? (
        <Skeleton active paragraph={{ rows: 2 }} title={false} />
      ) : attempts.length === 0 ? (
        <Typography.Text type="secondary">{text("empty")}</Typography.Text>
      ) : (
        <List
          dataSource={attempts}
          itemLayout="vertical"
          renderItem={(payment) => (
            <List.Item key={payment.id}>
              <Flex gap={4} vertical>
                <Flex align="center" gap={8} justify="space-between" wrap>
                  <Flex align="center" gap={8} wrap>
                    <Typography.Text>{text("attempt", { number: payment.attemptNumber })}</Typography.Text>
                    <StatusTag label={named("states", payment.status)} tone={statusTone(payment.status, "payouts")} />
                  </Flex>
                  <Typography.Text className="tabular-nums" strong>{money(payment.amount, payment.currency)}</Typography.Text>
                </Flex>
                <Typography.Text type="secondary">
                  {[
                    named("methods", payment.paymentMethod),
                    payment.providerKey,
                    payment.succeededAt ? text("paidAt", { time: time(payment.succeededAt) }) : payment.scheduledAt ? text("scheduledAt", { time: time(payment.scheduledAt) }) : null,
                  ].filter(Boolean).join(", ")}
                </Typography.Text>
                {payment.providerReference ? (
                  <Typography.Text type="secondary">{text("reference", { reference: maskPaymentReference(payment.providerReference) })}</Typography.Text>
                ) : null}
                {failureText(payment) ? <Typography.Text type="danger">{failureText(payment)}</Typography.Text> : null}
                {actions.canDispatch(payment) ? (
                  <div>
                    <ConfirmActionModal
                      buttonType="primary"
                      confirmLabel={text("send")}
                      description={text("sendConfirm", { amount: money(payment.amount, payment.currency), provider: payment.providerKey ?? named("methods", payment.paymentMethod) })}
                      disabled={actions.pending}
                      onConfirm={async () => {
                        // Lỗi hiện ngay phía trên (`CommandError`), nên hộp hỏi đóng lại để thấy được.
                        await actions.execute({ action: "dispatch", payment }).catch(() => undefined);
                      }}
                      title={text("send")}
                      triggerAriaLabel={text("send")}
                      triggerLabel={text("send")}
                    />
                  </div>
                ) : null}
              </Flex>
            </List.Item>
          )}
          rowKey="id"
          size="small"
        />
      )}
    </section>
  );
};
