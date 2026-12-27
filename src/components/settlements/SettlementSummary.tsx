/** Tổng của kỳ, đúng số backend trả, và việc cần làm tiếp. */
import { Card, Descriptions, Flex, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";

const isZero = (value: number | string | null | undefined) => !value || Number(value) === 0;

export const SettlementSummary = ({ settlement }: { settlement: DriverSettlementView }) => {
  const { t } = useTranslation();
  const { deduction, money } = useSettlementText();
  const { currency, deductionAmount, grossEarnings, policyVersion, reimbursementAmount, settlementNet, status } = settlement;
  const text = (key: string, values?: Record<string, unknown>) => t(`driverSettlements.totals.${key}`, values);
  const step = status === "PAYMENT_SCHEDULED" || status === "PAID" ? "LOCKED" : status;

  const items = [
    { children: money(grossEarnings, currency), key: "earnings" },
    ...(isZero(reimbursementAmount) ? [] : [{ children: money(reimbursementAmount, currency), key: "reimbursements" }]),
    ...(isZero(deductionAmount) ? [] : [{ children: deduction(deductionAmount, currency), key: "deductions" }]),
  ];

  return (
    <Card title={text("title")}>
      <Flex gap={16} vertical>
        <Descriptions className="money-summary" column={1} items={items.map((item) => ({ ...item, label: text(item.key) }))} size="small" />
        <Flex align="center" gap={8} justify="space-between" wrap>
          <Typography.Text strong>{text("net")}</Typography.Text>
          <Typography.Text className="tabular-nums" strong style={{ fontSize: 20 }}>{money(settlementNet, currency)}</Typography.Text>
        </Flex>
        {status === "CANCELLED" || status === "REVERSED" ? null : (
          <Typography.Text type="secondary">{text(`next.${step}`)}</Typography.Text>
        )}
        {policyVersion ? <Typography.Text type="secondary">{text("policyVersion", { version: policyVersion })}</Typography.Text> : null}
      </Flex>
    </Card>
  );
};
