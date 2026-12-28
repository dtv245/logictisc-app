/** Các bản điều chỉnh và bản đảo đã lập từ quyết toán này. */
import { Alert, Button, Card } from "antd";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { SettlementMoneyCell, SettlementStatusTag, SettlementTypeCell } from "@/components/settlements/SettlementCells";
import { TagRows } from "@/components/ui/TagRows";
import { settlementPath } from "@/constants/routes";
import { useSettlements } from "@/hooks/settlements/settlement.query";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { isSettlementOpen } from "@/utils/settlements/settlementRows";

export const SettlementAdjustments = ({ settlement }: { settlement: DriverSettlementView }) => {
  const { t } = useTranslation();
  const { driverId, id, payPeriodId, status } = settlement;
  // Chỉ quyết toán đã khóa mới có bản điều chỉnh.
  const { error, isError, isFetching, refetch, settlements } = useSettlements({ driverId, payPeriodId }, { enabled: !isSettlementOpen(status) });
  const corrections = settlements.filter(({ parentSettlementId }) => parentSettlementId === id);
  if (!isError && corrections.length === 0) return null;

  return (
    <Card title={t("driverSettlements.history.title")}>
      {isError ? (
        <Alert
          action={<Button loading={isFetching} onClick={refetch} size="small">{t("actions.retry")}</Button>}
          message={apiErrorText(error, t, t("queryError.title"))}
          showIcon
          type="warning"
        />
      ) : (
        <TagRows
          rows={corrections.map((correction) => ({
            key: correction.id,
            main: <Link to={settlementPath(correction.id)}><SettlementTypeCell settlement={correction} /></Link>,
            sub: <SettlementMoneyCell currency={correction.currency} value={correction.settlementNet} />,
            tag: <SettlementStatusTag status={correction.status} />,
          }))}
        />
      )}
    </Card>
  );
};
