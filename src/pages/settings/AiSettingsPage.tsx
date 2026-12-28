/** Cài đặt AI: AI đang chạy ở đâu, chấm điểm thế nào, gửi gì ra ngoài. Chỉ xem, vì chỉ máy chủ đổi được. */
import { Alert, Card, Skeleton, Tabs } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { AiGeneralTab } from "@/components/settings/AiGeneralTab";
import { AiRequiredInfoTab } from "@/components/settings/AiRequiredInfoTab";
import { AiRunLog } from "@/components/settings/AiRunLog";
import { AiScoringTab } from "@/components/settings/AiScoringTab";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAiSettings } from "@/hooks/ai/useAiSettings";
import { ApiHttpError } from "@/lib/httpError";
import type { AiSettings } from "@/types/ai/aiSettings.types";
import { apiErrorText } from "@/utils/http/apiErrorText";

import "./AiSettings.scss";

const TITLE_ID = "ai-settings-title";
const TABS = ["general", "scoring", "checks", "log"] as const;

export const AiSettingsPage = () => {
  const { t } = useTranslation();
  const [search, setSearch] = useSearchParams();
  const settings = useAiSettings();
  const active = TABS.find((key) => key === search.get("tab")) ?? "general";

  const withSettings = (render: (loaded: AiSettings) => ReactNode) => {
    if (settings.data) return render(settings.data);
    if (settings.error instanceof ApiHttpError && settings.error.statusCode === 403) return <ForbiddenState />;
    if (settings.error) {
      return (
        <QueryErrorState
          description={apiErrorText(settings.error, t, t("aiSettings.error"))}
          onRetry={() => void settings.refetch()}
          retrying={settings.isFetching}
        />
      );
    }
    return <Card><Skeleton active paragraph={{ rows: 8 }} /></Card>;
  };
  const content = {
    checks: <AiRequiredInfoTab />,
    general: withSettings((loaded) => <AiGeneralTab settings={loaded} />),
    log: <AiRunLog />,
    scoring: withSettings((loaded) => <AiScoringTab settings={loaded} />),
  };

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page ai-settings">
      <PageHeader
        breadcrumb={[t("settings.title"), t("aiSettings.title")]}
        id={TITLE_ID}
        showTitle
        summary={t("aiSettings.adminOnly")}
        title={t("aiSettings.title")}
      />
      <Alert message={t("aiSettings.readOnly")} showIcon type="info" />
      <Tabs
        activeKey={active}
        destroyOnHidden
        items={TABS.map((key) => ({ children: content[key], key, label: t(`aiSettings.tabs.${key}`) }))}
        onChange={(key) => setSearch(key === "general" ? {} : { tab: key }, { replace: true })}
      />
    </main>
  );
};
