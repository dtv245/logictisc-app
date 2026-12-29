/** Một quyết toán của tài xế: xem công từng chuyến, xử lý chuyến lệch km, gửi duyệt, duyệt và khóa. */
import { Card, Col, Flex, Row, Skeleton } from "antd";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";

import { CreateAdjustmentModal } from "@/components/settlements/CreateAdjustmentModal";
import { SettlementActions, SettlementNextStep, type SettlementDialog } from "@/components/settlements/SettlementActions";
import { SettlementAdjustments } from "@/components/settlements/SettlementAdjustments";
import { SettlementStatusTag } from "@/components/settlements/SettlementCells";
import { SettlementCheckAlert } from "@/components/settlements/SettlementCheckAlert";
import { CommandError } from "@/components/ui/CommandError";
import { SettlementLinesTable } from "@/components/settlements/SettlementLinesTable";
import { SettlementReasonModal } from "@/components/settlements/SettlementReasonModal";
import { SettlementSteps } from "@/components/settlements/SettlementSteps";
import { SettlementSummary } from "@/components/settlements/SettlementSummary";
import { SettlementTripsCard } from "@/components/settlements/SettlementTripsCard";
import { ForbiddenState, NotFoundState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { routes, settlementPath } from "@/constants/routes";
import { useSettlement } from "@/hooks/settlements/settlement.query";
import { useSettlementActions } from "@/hooks/settlements/useSettlementActions";
import { useSettlementPeriod } from "@/hooks/settlements/useSettlementPeriod";
import { useSettlementText } from "@/hooks/settlements/useSettlementText";
import { useSettlementTrips } from "@/hooks/settlements/useSettlementTrips";
import { ApiHttpError } from "@/lib/httpError";
import type { DriverSettlementView } from "@/types/settlements/settlement.dto";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { splitSettlementLines } from "@/utils/settlements/settlementRows";
import { isUuid } from "@/utils/validation/uuid";

const SettlementDetail = ({ settlement }: { settlement: DriverSettlementView }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { driver } = useSettlementText();
  const period = useSettlementPeriod();
  const actions = useSettlementActions(settlement);
  const [dialog, setDialog] = useState<{ kind: SettlementDialog; reason?: string }>();
  const { others, trips: rows } = useMemo(() => splitSettlementLines(settlement), [settlement]);
  const records = useSettlementTrips(rows, settlement.driverId);
  const { currency, id, parentSettlementId, settlementType, status } = settlement;
  const isOriginal = settlementType === "ORIGINAL";
  const title = t(`driverSettlements.detail.${settlementType}`, { driver: driver(settlement) });
  const { list } = routes.resources.settlements;
  const closeDialog = () => setDialog(undefined);
  const openSettlement = (target: string) => navigate(settlementPath(target));

  return (
    <div className="resource-list-page" data-testid="settlement-show-page">
      <PageHeader
        breadcrumb={[t("navigation.zones.payroll"), <Link key="list" to={list}>{t("navigation.items.settlements")}</Link>, title]}
        extra={
          <SettlementActions
            actions={actions}
            onOpenDialog={(kind) => setDialog({ kind })}
            settlement={settlement}
          />
        }
        onBack={() => navigate(list)}
        primary={
          <SettlementNextStep
            actions={actions}
            gapCount={records.trips.filter(({ gap }) => gap).length}
            settlement={settlement}
          />
        }
        summary={t("driverSettlements.periodLine", { period: period(settlement) })}
        tag={<SettlementStatusTag status={status} />}
        title={title}
      />
      <CommandError error={actions.error} />
      <SettlementSteps settlement={settlement} />
      <SettlementCheckAlert
        actions={actions}
        onRequireCheck={(reason) => setDialog({ kind: "requireValidation", reason })}
        settlement={settlement}
        trips={records.trips}
      />
      <Row gutter={[16, 16]}>
        <Col xl={17} xs={24}>
          <Flex gap={16} vertical>
            {isOriginal && (rows.length > 0 || others.length === 0) ? <SettlementTripsCard currency={currency} records={records} /> : null}
            {!isOriginal || others.length > 0 ? <SettlementLinesTable lines={others} settlementType={settlementType} /> : null}
          </Flex>
        </Col>
        <Col xl={7} xs={24}>
          <Flex gap={16} vertical>
            <SettlementSummary settlement={settlement} />
            {parentSettlementId ? (
              <Card size="small"><Link to={settlementPath(parentSettlementId)}>{t("driverSettlements.detail.parent")}</Link></Card>
            ) : null}
            <SettlementAdjustments settlement={settlement} />
          </Flex>
        </Col>
      </Row>
      <CreateAdjustmentModal
        actions={actions}
        currency={currency}
        key={id}
        onClose={closeDialog}
        onCreated={openSettlement}
        open={dialog?.kind === "adjustments"}
      />
      {dialog?.kind === "requireValidation" || dialog?.kind === "reversal" ? (
        <SettlementReasonModal
          action={dialog.kind}
          actions={actions}
          initialReason={dialog.reason}
          onClose={closeDialog}
          onDone={(result) => {
            closeDialog();
            if (result.id !== id) openSettlement(result.id);
          }}
        />
      ) : null}
    </div>
  );
};

export const SettlementShow = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { error, isError, isFetching, isForbidden, isLoading, refetch, settlement } = useSettlement(id);

  const statusCode = error instanceof ApiHttpError ? error.statusCode : undefined;

  if (!isUuid(id) || statusCode === 404) return <NotFoundState />;
  if (isForbidden || statusCode === 403) return <ForbiddenState />;
  if (isError || (!isLoading && !settlement)) {
    return <QueryErrorState description={apiErrorText(error, t, t("crud.loadError"))} onRetry={refetch} retrying={isFetching} />;
  }
  if (!settlement) return <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>;
  return <SettlementDetail key={settlement.id} settlement={settlement} />;
};
