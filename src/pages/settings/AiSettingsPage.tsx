/** Cài đặt AI: dùng dịch vụ nào, AI chạy ở đâu, chấm điểm thế nào, gửi gì ra ngoài. */
import { Alert, Card, Skeleton } from "antd";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { AiGeneralTab } from "@/components/settings/AiGeneralTab";
import { AiRequiredInfoTab } from "@/components/settings/AiRequiredInfoTab";
import { AiRunLog } from "@/components/settings/AiRunLog";
import { AiScoringTab } from "@/components/settings/AiScoringTab";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageTabs } from "@/components/ui/PageTabs";
import { useAiProvider } from "@/hooks/ai/useAiProvider";
import { useAiSettings } from "@/hooks/ai/useAiSettings";
import { ApiHttpError } from "@/lib/httpError";
import type { AiSettings } from "@/types/ai/aiSettings.types";
import { apiErrorText } from "@/utils/http/apiErrorText";

import "./AiSettings.scss";

const TABS = ["general", "scoring", "checks", "log"] as const;

export const AiSettingsPage = () => {
  const { t } = useTranslation();
  const [search, setSearch] = useSearchParams();
  const settings = useAiSettings();
  const provider = useAiProvider();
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
    general: withSettings((loaded) => <AiGeneralTab provider={provider} settings={loaded} />),
    log: <AiRunLog />,
    scoring: withSettings((loaded) => <AiScoringTab settings={loaded} />),
  };

  return (
    <div className="resource-list-page ai-settings">
      <PageHeader
        summary={t("aiSettings.adminOnly")}
        tabs={
          <PageTabs
            activeKey={active}
            items={TABS.map((key) => ({ key, label: t(`aiSettings.tabs.${key}`) }))}
            label={t("aiSettings.title")}
            onChange={(key) => setSearch(key === "general" ? {} : { tab: key }, { replace: true })}
          />
        }
        title={t("aiSettings.title")}
      />
      <Alert message={t(provider.settings.data ? "aiSettings.providerOnly" : "aiSettings.readOnly")} showIcon type="info" />
      {content[active]}
    </div>
  );
};
