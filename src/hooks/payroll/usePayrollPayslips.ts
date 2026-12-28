/**
 * Phiếu lương của từng tài xế trong bảng lương đã khóa sổ. Backend phát hành phiếu ngay khi khóa và trả
 * lại đúng các phiếu đó khi được hỏi, nên gọi nhiều lần không tạo thêm phiếu.
 */
import { useCan } from "@refinedev/core";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { payrollApi } from "@/api/payroll/payroll.api";
import { downloadPayslipPdf, savePayslipPdf, type PayslipDownloader } from "@/api/payslips/payslip.api";
import { RAW_RESPONSE_META } from "@/constants/api";
import { useFrozenCustomMutation } from "@/hooks/crud/useFrozenCustomMutation";
import type { PayrollItem, PayrollRun } from "@/types/payroll/payroll.dto";
import type { PayslipDto } from "@/types/payslips/payslip.dto";
import { isPayrollLocked } from "@/utils/payroll/payrollRows";

export const usePayrollPayslips = (run: PayrollRun, download?: PayslipDownloader) => {
  const { t } = useTranslation();
  // Khóa sổ là lệnh phát hành phiếu, nên lấy phiếu cần đúng quyền đó.
  const access = useCan({ resource: "payroll", action: "PAYROLL_LOCK" });
  const { mutateAsync } = useFrozenCustomMutation<PayslipDto[]>();
  const flight = useRef(false);
  const [pending, setPending] = useState<"download" | "open">();
  const [error, setError] = useState<Error | null>(null);
  const canUse = access.data?.can === true && isPayrollLocked(run.status);

  const withPayslip = async (kind: "download" | "open", item: PayrollItem, handle: (payslipId: string) => Promise<void> | void) => {
    if (flight.current || !canUse) return;
    flight.current = true;
    setPending(kind);
    setError(null);
    try {
      const { data } = await mutateAsync({
        errorNotification: false, meta: RAW_RESPONSE_META, method: "post", successNotification: false, url: payrollApi.payslips(run.id), values: {},
      });
      const payslip = data.find(({ payrollItemId }) => payrollItemId === item.id);
      if (!payslip) throw new Error(t("payrollRuns.slip.missing"));
      await handle(payslip.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(t("payrollRuns.slip.pdfFailed")));
    } finally {
      flight.current = false;
      setPending(undefined);
    }
  };

  return {
    canDownload: canUse && Boolean(download),
    canOpen: canUse,
    clearError: () => setError(null),
    downloadPdf: (item: PayrollItem) =>
      withPayslip("download", item, async (id) => {
        if (download) savePayslipPdf(id, await downloadPayslipPdf(id, download));
      }),
    error,
    open: (item: PayrollItem, go: (payslipId: string) => void) => withPayslip("open", item, go),
    pending,
  };
};
