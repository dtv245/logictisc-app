/** Chi tiết đơn hàng: tình trạng và việc kế tiếp, chứng từ, hàng, nhật ký, tuyến, hồ sơ liên quan, tiền. */
import { useCan, useShow } from "@refinedev/core";
import { Card, Col, Flex, Row, Skeleton } from "antd";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { LoadAiPanel } from "@/components/loads/ai/LoadAiPanel";
import { LoadFinancialPanel } from "@/components/loads/finance/LoadFinancialPanel";
import { LoadDocumentsPanel } from "@/components/loads/show/LoadDocumentsPanel";
import { LoadEventsCard } from "@/components/loads/show/LoadEventsCard";
import { LoadExceptionReportModal } from "@/components/loads/show/LoadExceptionReportModal";
import { LoadExceptionsCard } from "@/components/loads/show/LoadExceptionsCard";
import { LoadItemsCard } from "@/components/loads/show/LoadItemsCard";
import { LoadLarkCard } from "@/components/loads/show/LoadLarkCard";
import { LoadMissingInfoCard } from "@/components/loads/show/LoadMissingInfoCard";
import { LoadMoneyCard } from "@/components/loads/show/LoadMoneyCard";
import { LoadRelatedCard } from "@/components/loads/show/LoadRelatedCard";
import { LoadRouteCard } from "@/components/loads/show/LoadRouteCard";
import { LoadShowHeader } from "@/components/loads/show/LoadShowHeader";
import { LoadSummaryCard } from "@/components/loads/show/LoadSummaryCard";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { QuickViewDrawer } from "@/components/ui/QuickViewDrawer";
import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useLoadJourney } from "@/hooks/loads/useLoadJourney";
import { ApiHttpError } from "@/lib/httpError";
import type { ApiError } from "@/types/api.types";
import type { Load } from "@/types/loads/load.types";
import { apiErrorText } from "@/utils/apiErrorText";

/** `?tab=` của các link trong app và link đã chia sẻ trước đây: thẻ cần cuộn tới. */
const SECTIONS: Readonly<Record<string, string>> = {
  dispatch: "load-related",
  documents: "load-documents",
  exceptions: "load-exceptions",
  "lark-base": "load-lark-base",
  missing: "load-missing",
  progress: "load-events",
  timeline: "load-events",
  trip: "load-related",
};

/** Người dùng được xem ít nhất một phần tài chính; từng phần tự kiểm tra quyền lần nữa. */
const useCanViewFinance = () => {
  const cost = useCan({ resource: "shipment-costs", action: "COST_VIEW" });
  const accessorial = useCan({ resource: "accessorials", action: "ACCESSORIAL_VIEW" });
  const profit = useCan({ resource: "profitability", action: "PROFITABILITY_VIEW" });
  const rating = useCan({ resource: "rates", action: "RATE_PREVIEW" });
  return [cost, accessorial, profit, rating].some(({ data }) => data?.can === true);
};

const LoadDetail = ({ load }: { load: Load }) => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [isReporting, setIsReporting] = useState(false);
  const journey = useLoadJourney(load);
  const { enabled: isAiEnabled } = useAiFeatures();
  const canSyncLark = useCan({ resource: "loads", action: "LARK_BASE_SYNC" }).data?.can === true;
  const canViewFinance = useCanViewFinance();

  const tab = params.get("tab") ?? "";
  const section = SECTIONS[tab];
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView({ block: "start" });
  }, [section]);

  const showTab = (next?: string) =>
    setParams((current) => {
      const updated = new URLSearchParams(current);
      if (next) updated.set("tab", next);
      else updated.delete("tab");
      return updated;
    }, { replace: true });

  return (
    <main className="resource-list-page" data-testid="load-show-page">
      <LoadShowHeader load={load} onReportException={() => setIsReporting(true)} />
      <LoadSummaryCard journey={journey} load={load} />

      <Row gutter={[16, 16]}>
        <Col xl={16} xs={24}>
          <Flex gap={16} vertical>
            <LoadMissingInfoCard load={load} />
            <LoadExceptionsCard loadId={load.id} />
            <LoadDocumentsPanel loadId={load.id} />
            <LoadItemsCard load={load} />
            <LoadEventsCard loadId={load.id} />
          </Flex>
        </Col>
        <Col xl={8} xs={24}>
          <Flex gap={16} vertical>
            <LoadRouteCard journey={journey} load={load} />
            <LoadRelatedCard journey={journey} load={load} onOpenAi={isAiEnabled ? () => showTab("ai") : undefined} />
            <LoadMoneyCard load={load} onOpenDetails={canViewFinance ? () => showTab("financial") : undefined} />
            {canSyncLark ? <LoadLarkCard loadId={load.id} /> : null}
          </Flex>
        </Col>
      </Row>

      <LoadExceptionReportModal loadId={load.id} onClose={() => setIsReporting(false)} open={isReporting} />
      <QuickViewDrawer
        onClose={() => showTab()}
        open={tab === "financial" && canViewFinance}
        title={t("loadDetail.money.title")}
        wide
      >
        <LoadFinancialPanel loadId={load.id} />
      </QuickViewDrawer>
      <QuickViewDrawer
        onClose={() => showTab()}
        open={tab === "ai" && isAiEnabled}
        title={t("loadDetail.ai", { number: load.number })}
        wide
      >
        <LoadAiPanel loadId={load.id} />
      </QuickViewDrawer>
    </main>
  );
};

export const LoadShow = () => {
  const { t } = useTranslation();
  const { queryResult } = useShow<Load, ApiError>({ resource: "loads" });
  const { error } = queryResult;
  const load = queryResult.data?.data;

  if (error instanceof ApiHttpError && error.statusCode === 403) return <ForbiddenState />;
  if (queryResult.isError) {
    return (
      <QueryErrorState
        description={apiErrorText(error, t, t("crud.loadError"))}
        onRetry={() => void queryResult.refetch()}
        retrying={queryResult.isFetching}
      />
    );
  }
  if (queryResult.isLoading || !load) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }
  return <LoadDetail key={load.id} load={load} />;
};
