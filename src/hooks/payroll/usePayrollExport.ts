/** Tải bảng lương đang xem ra tệp Excel, đúng các cột trên màn hình và chi tiết khấu trừ. */
import { useTranslation } from "react-i18next";

import type { PayrollRun } from "@/types/payroll/payroll.dto";
import { payrollAmounts, type PayrollAmounts } from "@/utils/payroll/payrollRows";
import { downloadXlsx } from "@/utils/export/xlsx";

const FIELDS: readonly (keyof PayrollAmounts)[] = ["gross", "insurance", "incomeTax", "other", "reimbursement", "net"];

export const usePayrollExport = (run: PayrollRun, title: string, nameOf: (item: PayrollRun["items"][number]) => string) => {
  const { t } = useTranslation();
  return () =>
    downloadXlsx(`${title.toLowerCase().replace(/[\\/:*?"<>|\s]+/g, "-")}.xlsx`, [{
      name: t("payrollRuns.title.plain"),
      rows: [
        [t("payrollRuns.export.driver"), ...FIELDS.map((field) => t(`payrollRuns.slip.${field}`)), t("payrollRuns.cases.currency"), t("payrollRuns.export.payment")],
        ...run.items.map((item) => {
          const amounts = payrollAmounts(item);
          return [
            nameOf(item),
            ...FIELDS.map((field) => amounts[field]?.toNumber() ?? null),
            item.currency,
            t(`payrollRuns.itemStatus.${item.status}`, { defaultValue: item.status }),
          ];
        }),
      ],
    }]);
};
