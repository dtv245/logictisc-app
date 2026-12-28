/** Câu nói rõ vì sao chưa chốt được lãi của một dòng. */
import { useTranslation } from "react-i18next";

import type { ProfitFigures } from "@/utils/profitability/profitRows";

export const useProfitText = () => {
  const { t } = useTranslation();
  const missing = ({ gaps }: ProfitFigures) =>
    gaps.filter((gap) => gap !== "invoice" && gap !== "cost").map((gap) => t(`profit.gaps.${gap}`)).join(", ");
  return {
    /** Các khoản còn thiếu, dùng trong câu. */
    missing,
    note: (row: ProfitFigures): string | null => {
      if (row.gaps.includes("invoice")) return t("profit.gaps.noInvoice");
      if (row.gaps.includes("cost")) return t("profit.gaps.noCost");
      return row.gaps.length > 0 ? t("profit.gaps.provisional", { items: missing(row) }) : null;
    },
  };
};
