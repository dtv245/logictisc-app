/** Tên bảng lương theo kỳ: kỳ đúng một tháng thì gọi theo tháng, kỳ khác gọi theo ngày đầu và ngày cuối. */
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import { usePayPeriods } from "@/hooks/settlements/settlement.query";
import { formatDateOnly } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { isFullMonth } from "@/utils/payroll/payrollRows";

const monthName = (day: string, language: string) => {
  const [year, month] = day.split("-");
  return language.startsWith("vi")
    ? `${month}/${year}`
    : formatDateOnly(day, { format: { month: "long", year: "numeric" }, locale: toIntlLocale(language) });
};

export const usePayrollTitle = () => {
  const { i18n: { language }, t } = useTranslation();
  const { payPeriods } = usePayPeriods();
  const { periodText } = usePayrollText();

  return useCallback((payPeriodId: string) => {
    const period = payPeriods.find(({ id }) => id === payPeriodId);
    if (!period) return t("payrollRuns.title.plain");
    return isFullMonth(period)
      ? t("payrollRuns.title.month", { month: monthName(period.startDate, language) })
      : t("payrollRuns.title.period", { period: periodText(period) });
  }, [language, payPeriods, periodText, t]);
};
