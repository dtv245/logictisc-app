/** Các khoản trên một phiếu lương, từ công chuyến xuống thực nhận. */
import { Descriptions } from "antd";
import { useTranslation } from "react-i18next";

import { usePayrollText } from "@/hooks/payroll/usePayrollText";
import type { PayrollAmounts } from "@/utils/payroll/payrollRows";

const DEDUCTED = ["insurance", "incomeTax", "other"] as const;

export const PayslipFigures = ({ amounts, currency }: { amounts: PayrollAmounts; currency: string }) => {
  const { t } = useTranslation();
  const { deduction, money } = usePayrollText();
  const row = (key: keyof PayrollAmounts, value: string) => ({
    children: <span data-testid={`payslip-${key}`}>{value}</span>,
    key,
    label: t(`payrollRuns.slip.${key}`),
  });

  return (
    <Descriptions
      bordered
      className="payslip-figures"
      column={1}
      items={[
        row("gross", money(amounts.gross, currency)),
        ...DEDUCTED.map((key) => row(key, amounts[key]?.isZero() ? money(0, currency) : deduction(amounts[key], currency))),
        ...(amounts.reimbursement?.isZero() ? [] : [row("reimbursement", money(amounts.reimbursement, currency))]),
        {
          ...row("net", ""),
          children: <strong data-testid="payslip-net" style={{ fontSize: 16 }}>{money(amounts.net, currency)}</strong>,
          label: <strong>{t("payrollRuns.slip.net")}</strong>,
        },
      ]}
      size="small"
    />
  );
};
