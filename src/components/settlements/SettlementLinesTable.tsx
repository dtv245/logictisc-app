/** Các khoản không thuộc chuyến nào: công theo giờ, hoàn trả, khoản trừ; và mọi khoản của bản điều chỉnh. */
import { Card, Table, type TableColumnsType } from "antd";
import { useTranslation } from "react-i18next";

import { SettlementMoneyCell } from "@/components/settlements/SettlementCells";
import { EmptyState } from "@/components/ui/EmptyState";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import type { SettlementLineView, SettlementType } from "@/types/settlements/settlement.dto";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { settlementLineDisplay } from "@/utils/settlements/settlementLineDisplay";
import { settlementLineNote } from "@/utils/settlements/settlementRows";

interface SettlementLinesTableProps {
  lines: readonly SettlementLineView[];
  settlementType: SettlementType;
}

export const SettlementLinesTable = ({ lines, settlementType }: SettlementLinesTableProps) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const text = (key: string) => t(`driverSettlements.others.${key}`);
  const nameOf = ({ lineType }: SettlementLineView) => t(`driverSettlements.lines.${lineType}`, { defaultValue: lineType });

  const columns: TableColumnsType<SettlementLineView> = [
    { key: "name", render: (_, line) => <TwoLineCell main={nameOf(line)} sub={settlementLineNote(line, settlementType)} />, title: text("name") },
    { align: "right", className: "tabular-nums", key: "quantity", render: (_, line) => settlementLineDisplay(line, t, locale).quantity, title: text("quantity") },
    { align: "right", className: "tabular-nums", key: "rate", render: (_, line) => settlementLineDisplay(line, t, locale).rate, title: text("rate") },
    {
      align: "right",
      className: "tabular-nums",
      key: "amount",
      render: (_, { amount, currency, lineClass }) => (
        <SettlementMoneyCell currency={currency} isDeduction={lineClass === "DEDUCTION"} isStrong value={amount} />
      ),
      title: text("amount"),
    },
  ];

  return (
    <Card className="table-card" title={text(settlementType === "ORIGINAL" ? "title" : "adjustmentTitle")}>
      <Table<SettlementLineView>
        columns={columns}
        dataSource={lines}
        locale={{ emptyText: <EmptyState title={t("driverSettlements.trips.none")} /> }}
        pagination={false}
        rowKey="id"
        scroll={{ x: "max-content" }}
        size="middle"
      />
    </Card>
  );
};
