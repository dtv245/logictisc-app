/**
 * LoadShow (/loads/show/:id) — hồ sơ chi tiết Load (TMS-05).
 * Trang chỉ ghép các khối trong components/loads/show; mỗi tab chỉ mount (và gọi API) khi được mở.
 */
import { LoadLarkSyncPanel } from "@/components/loads/show/LoadLarkSyncPanel";
import { Show } from "@refinedev/antd";
import { useCan, useShow } from "@refinedev/core";
import { Alert, Button, Tabs } from "antd";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

import { LoadAiPanel } from "@/components/loads/ai/LoadAiPanel";
import { LoadDocumentsPanel } from "@/components/loads/show/LoadDocumentsPanel";
import { LoadExceptionsPanel } from "@/components/loads/show/LoadExceptionsPanel";
import { LoadFinancialPanel } from "@/components/loads/finance/LoadFinancialPanel";
import { LoadTimelinePanel } from "@/components/loads/show/LoadTimelinePanel";
import { LoadDispatchTab } from "@/components/loads/show/LoadDispatchTab";
import { LoadMetrics } from "@/components/loads/show/LoadMetrics";
import { LoadOverviewTab } from "@/components/loads/show/LoadOverviewTab";
import { LoadProgress } from "@/components/loads/show/LoadProgress";
import { LoadShowHeader } from "@/components/loads/show/LoadShowHeader";
import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import type { ApiError } from "@/types/api.types";
import type { Load } from "@/types/loads/load.types";
import { deriveRisk } from "@/utils/tms-flow/status";

const LOAD_SHOW_TABS = new Set(["overview", "dispatch", "progress", "documents", "financial", "ai", "exceptions", "lark-base"]);
/** Khóa tab cũ vẫn mở đúng tab mới (link đã chia sẻ trước đây). */
const LEGACY_TABS: Record<string, string> = { trip: "dispatch", timeline: "progress" };

const requestedTab = () => {
  const raw = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("tab");
  const key = raw ? (LEGACY_TABS[raw] ?? raw) : null;
  return key && LOAD_SHOW_TABS.has(key) ? key : "overview";
};

export const LoadShow = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { queryResult } = useShow<Load, ApiError>({
    resource: "loads",
    id,
    queryOptions: {
      enabled: Boolean(id),
    },
  });
  const [activeTab, setActiveTab] = useState<string>(requestedTab);
  const { enabled: isAiEnabled } = useAiFeatures();
  const larkAccess = useCan({ resource: "loads", action: "LARK_BASE_SYNC" });
  const costAccess = useCan({ resource: "shipment-costs", action: "COST_VIEW" });
  const accessorialAccess = useCan({ resource: "accessorials", action: "ACCESSORIAL_VIEW" });
  const profitAccess = useCan({ resource: "profitability", action: "PROFITABILITY_VIEW" });
  const ratingAccess = useCan({ resource: "rates", action: "RATE_PREVIEW" });
  // Tab Tài chính hiện khi có ít nhất một khối tài chính được phép (LoadFinancialPanel tự lọc từng khối).
  const canViewFinancial = [costAccess, accessorialAccess, profitAccess, ratingAccess].some((access) => access.data?.can === true);

  const load = queryResult.data?.data;
  const loadId = load?.id ? String(load.id) : "";

  if (queryResult.isError) {
    return (
      <Alert
        action={
          <Button onClick={() => void queryResult.refetch()} size="small">
            {t("actions.retry")}
          </Button>
        }
        description={queryResult.error?.message}
        message={t("crud.loadError")}
        showIcon
        type="error"
      />
    );
  }

  if (queryResult.isLoading || !load) {
    return (
      <Show isLoading={true}>
        <div style={{ minHeight: 200 }} />
      </Show>
    );
  }

  // Tab được yêu cầu nhưng người dùng không có quyền xem → quay về Tổng quan thay vì trang trống.
  const hiddenTabs = new Set([
    ...(larkAccess.data?.can === true ? [] : ["lark-base"]),
    ...(isAiEnabled ? [] : ["ai"]),
    ...(canViewFinancial ? [] : ["financial"]),
  ]);
  const currentTab = hiddenTabs.has(activeTab) ? "overview" : activeTab;
  const risk = deriveRisk(load);
  const lazy = (key: string, view: () => JSX.Element) => (currentTab === key ? view() : null);

  const tabItems = [
    { key: "overview", label: t("loadShow.tabs.overview"), children: lazy("overview", () => <LoadOverviewTab load={load} />) },
    { key: "dispatch", label: t("loadShow.tabs.dispatch"), children: lazy("dispatch", () => <LoadDispatchTab load={load} />) },
    { key: "progress", label: t("loadShow.tabs.progress"), children: lazy("progress", () => <LoadTimelinePanel loadId={loadId} />) },
    { key: "documents", label: t("loadShow.tabs.documents"), children: lazy("documents", () => <LoadDocumentsPanel key={loadId} loadId={loadId} />) },
    ...(canViewFinancial
      ? [{ key: "financial", label: t("loadShow.tabs.financial"), children: lazy("financial", () => <LoadFinancialPanel loadId={loadId} />) }]
      : []),
    ...(isAiEnabled ? [{ key: "ai", label: t("loadShow.tabs.ai"), children: lazy("ai", () => <LoadAiPanel loadId={loadId} />) }] : []),
    { key: "exceptions", label: t("loadShow.tabs.exceptions"), children: lazy("exceptions", () => <LoadExceptionsPanel loadId={loadId} />) },
    ...(larkAccess.data?.can === true
      ? [{ key: "lark-base", label: "Lark Base", children: lazy("lark-base", () => <LoadLarkSyncPanel key={loadId} loadId={loadId} />) }]
      : []),
  ];

  return (
    <Show
      isLoading={queryResult.isLoading}
      breadcrumb={null}
      goBack={null}
      // Refine thay null bằng tiêu đề/nút mặc định (Edit không kiểm tra trạng thái khóa) → tắt hẳn; LoadShowHeader thay thế.
      headerButtons={() => null}
      title={false}
      data-testid="load-show-page"
    >
      <LoadShowHeader load={load} risk={risk} onOpenTab={setActiveTab} canOpenFinancial={canViewFinancial} />
      <LoadProgress load={load} risk={risk} />
      <LoadMetrics load={load} />
      <Tabs activeKey={currentTab} onChange={setActiveTab} items={tabItems} data-testid="load-detail-tabs" />
    </Show>
  );
};
