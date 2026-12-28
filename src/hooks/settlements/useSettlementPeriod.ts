/** Kỳ của một quyết toán: ngày đầu đến ngày cuối; chưa đọc được kỳ thì ghi mã kỳ. */
import { useCallback } from "react";

import { usePayPeriods } from "@/hooks/settlements/settlement.query";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";

export const useSettlementPeriod = () => {
  const { payPeriods } = usePayPeriods();
  const { periodText } = useSettlementText();

  return useCallback(({ payPeriodCode, payPeriodId }: Pick<DriverSettlementView, "payPeriodCode" | "payPeriodId">) => {
    const period = payPeriods.find(({ id }) => id === payPeriodId);
    return period ? periodText(period) : (payPeriodCode ?? "—");
  }, [payPeriods, periodText]);
};
