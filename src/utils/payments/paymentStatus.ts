/** Phiếu thu đang ở bước nào và hóa đơn còn phải thu bao nhiêu. */
import type { Invoice } from "@/types/invoices/invoice.types";
import type { Payment } from "@/types/payments/payments.types";
import type { StatusTone } from "@/types/status.types";
import { isStatus } from "@/utils/status/statusMatch";

/** Cùng nhóm trạng thái backend dùng khi tính tuổi nợ (`ReceivablesAging`). */
const SETTLED = ["COMPLETED", "PAID", "SUCCEEDED", "SETTLED"] as const;
const CANCELLED = ["CANCELLED", "VOID"] as const;

export type PaymentStep = "cancelled" | "pending" | "settled";

export const paymentStep = ({ status }: Pick<Payment, "status">): PaymentStep => {
  if (SETTLED.some((value) => isStatus(status, value))) return "settled";
  return CANCELLED.some((value) => isStatus(status, value)) ? "cancelled" : "pending";
};

const sum = (payments: readonly Payment[], step: PaymentStep) =>
  payments.reduce((total, payment) => total + (paymentStep(payment) === step ? Number(payment.amountAmount) : 0), 0);

const STEP_TONES: Readonly<Record<PaymentStep, StatusTone>> = { cancelled: "neutral", pending: "warning", settled: "success" };

export const paymentStepTone = (payment: Pick<Payment, "status">): StatusTone => STEP_TONES[paymentStep(payment)];

/** Còn phải thu chỉ trừ tiền đã đối chiếu; phiếu còn chờ được nêu riêng. */
export const summarizePayments = ({ totalAmount }: Pick<Invoice, "totalAmount">, payments: readonly Payment[]) => {
  const collected = sum(payments, "settled");
  return { collected, outstanding: Math.max(0, Number(totalAmount ?? 0) - collected), pending: sum(payments, "pending") };
};
