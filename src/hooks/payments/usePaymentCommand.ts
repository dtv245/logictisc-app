/** Ghi, sửa ghi chú và hủy phiếu thu. Mỗi lần mở form là một mã chống ghi trùng, gửi lại vẫn là đúng phiếu đó. */
import { useDataProvider, useInvalidate } from "@refinedev/core";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { createPaymentCommands } from "@/api/payments/paymentCommands";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { normalizeHttpError, type ApiHttpError } from "@/lib/httpError";
import type { Payment } from "@/types/payments/payments.types";

type PaymentCommands = ReturnType<typeof createPaymentCommands>;

interface RunOptions {
  onError?: (error: ApiHttpError) => void;
  /** Phiếu đang sửa hoặc hủy, để đọc lại khi máy chủ báo nó đã đổi. */
  payment?: Payment;
}

/** Các số liệu tính từ phiếu thu, ngoài hai danh sách. */
const DERIVED_QUERIES = ["customer-balance", "load-finance", "profitability", "receivables-aging"];

export const usePaymentCommand = () => {
  const provider = useDataProvider();
  const invalidate = useInvalidate();
  const client = useQueryClient();
  const { tenant } = useCurrentTenant();
  const user = useCurrentUser();
  const { commands } = useMemo(
    () => ({ commands: createPaymentCommands(provider().custom!), scope: [tenant?.tenantKey, user.data?.id] }),
    [provider, tenant?.tenantKey, user.data?.id],
  );
  const inFlight = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<ApiHttpError | null>(null);

  const refresh = async (payment?: Payment) => {
    await Promise.all([
      invalidate({ resource: "payments", invalidates: ["list", "detail"], ...(payment?.id ? { id: payment.id } : {}) }),
      ...(payment?.invoiceId ? [invalidate({ resource: "invoices", invalidates: ["list", "detail"], id: payment.invoiceId })] : []),
      client.invalidateQueries({
        predicate: ({ queryKey }) => queryKey[1] === tenant?.tenantKey && DERIVED_QUERIES.includes(String(queryKey[0])),
        refetchType: "active",
      }),
    ]);
  };

  /** Trả phiếu sau khi lưu, hoặc `undefined` nếu chưa lưu được. */
  const run = async (send: (commands: PaymentCommands) => Promise<Payment>, { onError, payment }: RunOptions = {}) => {
    if (inFlight.current) return undefined;
    inFlight.current = true;
    setIsSaving(true);
    setError(null);
    try {
      const saved = await send(commands);
      await refresh(saved);
      return saved;
    } catch (cause) {
      const failure = normalizeHttpError(cause);
      // Máy chủ từ chối rõ ràng thì cho sửa rồi gửi phiếu khác. Các lỗi còn lại phải gửi lại đúng phiếu cũ.
      if (commands.canReviseCreate()) commands.reviseRejectedCreate();
      if ([409, 422].includes(failure.statusCode)) await refresh(payment);
      setError(failure);
      onError?.(failure);
      return undefined;
    } finally {
      inFlight.current = false;
      setIsSaving(false);
    }
  };

  return {
    error,
    /** Lần gửi trước chưa rõ kết quả: chỉ được gửi lại đúng nội dung đó. */
    isFrozen: commands.hasCreateIntent() && !commands.isCreateResolved(),
    isSaving,
    run,
  };
};
