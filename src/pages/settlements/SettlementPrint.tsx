/** Bảng công để tài xế xem lại và ký, khổ A4, nằm ngoài khung app để bản in sạch. */
import { Button, Skeleton, Typography } from "antd";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { SettlementSheet } from "@/components/settlements/SettlementSheet";
import { NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import { LinkButton } from "@/components/ui/LinkButton";
import { settlementPath } from "@/constants/routes";
import { useSettlement } from "@/hooks/settlements/settlement.query";
import { useSettlementTrips } from "@/hooks/settlements/useSettlementTrips";
import { ApiHttpError } from "@/lib/httpError";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { splitSettlementLines } from "@/utils/settlements/settlementRows";
import { isUuid } from "@/utils/validation/uuid";
import "@/styles/print-sheet.scss";

const PrintableSettlement = ({ settlement }: { settlement: DriverSettlementView }) => {
  const { t } = useTranslation();
  const { others, trips: rows } = useMemo(() => splitSettlementLines(settlement), [settlement]);
  const records = useSettlementTrips(rows, settlement.driverId);
  const text = (key: string) => t(`driverSettlements.print.${key}`);

  return (
    <main aria-label={text("page")} className="print-page">
      <div className="print-page__toolbar">
        <LinkButton to={settlementPath(settlement.id)}>{text("back")}</LinkButton>
        <Typography.Text type="secondary">{text("hint")}</Typography.Text>
        {/* Chờ đọc xong tên và số km các chuyến, để không in ra tờ giấy thiếu. */}
        <Button disabled={records.isLoading} onClick={() => window.print()} type="primary">{text("print")}</Button>
      </div>
      <SettlementSheet others={others} records={records} settlement={settlement} />
    </main>
  );
};

export const SettlementPrint = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { error, isError, isFetching, isLoading, refetch, settlement } = useSettlement(id);

  if (!isUuid(id) || (error instanceof ApiHttpError && error.statusCode === 404)) return <NotFoundState />;
  if (isError || (!isLoading && !settlement)) {
    return <QueryErrorState description={apiErrorText(error, t, t("crud.loadError"))} onRetry={refetch} retrying={isFetching} />;
  }
  if (!settlement) return <div className="print-page"><Skeleton active paragraph={{ rows: 12 }} /></div>;
  return <PrintableSettlement settlement={settlement} />;
};
