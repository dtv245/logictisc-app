/** Cách ghi số tiền và ngày trên các màn lương theo ngôn ngữ đang chọn. */
import { useCustomerFormat } from "@/hooks/customers/useCustomerFormat";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";

export const usePayrollText = () => {
  const { date, instantTime: time } = useCustomerFormat();
  const { day, deduction, money, periodText } = useSettlementText();
  return { date, day, deduction, money, periodText, time };
};
