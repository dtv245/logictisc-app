/** Cột của danh sách quyết toán. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  SettlementDriverCell,
  SettlementMoneyCell,
  SettlementPeriodCell,
  SettlementStatusTag,
  SettlementTypeCell,
} from "@/components/settlements/SettlementCells";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";

export const settlementColumns = createCrudColumns<DriverSettlementView>(
  "settlements",
  [
    {
      dataIndex: "driverName",
      titleKey: "driverSettlements.columns.driver",
      render: (_, settlement) => <SettlementDriverCell settlement={settlement} />,
    },
    {
      dataIndex: "payPeriodId",
      titleKey: "driverSettlements.columns.period",
      render: (_, settlement) => <SettlementPeriodCell settlement={settlement} />,
    },
    {
      dataIndex: "settlementType",
      titleKey: "driverSettlements.columns.type",
      render: (_, settlement) => <SettlementTypeCell settlement={settlement} />,
    },
    {
      dataIndex: "grossEarnings",
      titleKey: "driverSettlements.columns.earnings",
      numeric: true,
      render: (_, { currency, grossEarnings }) => <SettlementMoneyCell currency={currency} value={grossEarnings} />,
    },
    {
      dataIndex: "deductionAmount",
      titleKey: "driverSettlements.columns.deductions",
      numeric: true,
      render: (_, { currency, deductionAmount }) => <SettlementMoneyCell currency={currency} isDeduction value={deductionAmount} />,
    },
    {
      dataIndex: "reimbursementAmount",
      titleKey: "driverSettlements.columns.reimbursements",
      numeric: true,
      render: (_, { currency, reimbursementAmount }) => <SettlementMoneyCell currency={currency} value={reimbursementAmount} />,
    },
    {
      dataIndex: "settlementNet",
      titleKey: "driverSettlements.columns.net",
      numeric: true,
      render: (_, { currency, settlementNet }) => <SettlementMoneyCell currency={currency} isStrong value={settlementNet} />,
    },
    {
      dataIndex: "status",
      titleKey: "driverSettlements.columns.status",
      width: 150,
      render: (_, { status }) => <SettlementStatusTag status={status} />,
    },
  ],
  { renderActions: null },
);
