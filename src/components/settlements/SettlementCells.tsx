/** Các ô và nhãn của quyết toán, dùng ở danh sách và trang chi tiết. */
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { StatusTag } from "@/components/ui/StatusTag";
import { settlementPath } from "@/constants/routes";
import { useSettlementPeriod } from "@/hooks/settlements/useSettlementPeriod";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import type { DriverSettlementView, SettlementStatus } from "@/types/settlements/settlement.dto";
import { statusTone } from "@/utils/status/statusTone";

export const SettlementStatusTag = ({ status }: { status: SettlementStatus }) => {
  const { t } = useTranslation();
  return <StatusTag label={t(`driverSettlements.status.${status}`, { defaultValue: status })} tone={statusTone(status, "payroll")} />;
};

export const SettlementDriverCell = ({ settlement }: { settlement: DriverSettlementView }) => {
  const { driver } = useSettlementText();
  return <Link className="table-number-link" to={settlementPath(settlement.id)}>{driver(settlement)}</Link>;
};

export const SettlementPeriodCell = ({ settlement }: { settlement: DriverSettlementView }) => <>{useSettlementPeriod()(settlement)}</>;

export const SettlementTypeCell = ({ settlement: { settlementType } }: { settlement: DriverSettlementView }) => (
  <>{useTranslation().t(`driverSettlements.types.${settlementType}`, { defaultValue: settlementType })}</>
);

interface SettlementMoneyCellProps {
  currency: string;
  /** Khoản trừ ghi kèm dấu trừ. */
  isDeduction?: boolean;
  isStrong?: boolean;
  value: number | string | null | undefined;
}

export const SettlementMoneyCell = ({ currency, isDeduction, isStrong, value }: SettlementMoneyCellProps) => {
  const { deduction, money } = useSettlementText();
  const text = (isDeduction ? deduction : money)(value, currency);
  return isStrong ? <strong>{text}</strong> : <>{text}</>;
};
