/** Tên tài xế và quyết toán của từng phần lương: bảng lương chỉ trả mã, nên đọc từ quyết toán cùng kỳ. */
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useSettlements } from "@/hooks/settlements/settlement.query";
import type { PayrollItem, PayrollRun } from "@/types/payroll/payroll.dto";

export const usePayrollDrivers = (run: Pick<PayrollRun, "payPeriodId">) => {
  const { t } = useTranslation();
  const { isError, isLoading, refetch, settlements } = useSettlements({ payPeriodId: run.payPeriodId });

  return useMemo(() => {
    const names = new Map(settlements.flatMap(({ driverId, driverName }) => (driverName?.trim() ? [[driverId, driverName.trim()] as const] : [])));
    return {
      isError,
      isLoading,
      nameOf: ({ driverId }: Pick<PayrollItem, "driverId">) => names.get(driverId) ?? t("payrollRuns.unknownDriver"),
      retry: refetch,
    };
  }, [isError, isLoading, refetch, settlements, t]);
};
