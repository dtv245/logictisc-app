/** Thẻ "Dịch vụ AI bên ngoài": đang dùng dịch vụ nào, và chỗ đổi khi máy chủ cho đổi. */
import { Alert, Card, Descriptions, Flex, Skeleton } from "antd";
import { useTranslation } from "react-i18next";

import { AiProviderForm } from "@/components/settings/AiProviderForm";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import { StatusTag } from "@/components/ui/StatusTag";
import type { useAiProvider } from "@/hooks/ai/useAiProvider";
import type { AiSettings } from "@/types/ai/aiSettings.types";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { apiErrorText } from "@/utils/http/apiErrorText";

interface AiProviderCardProps {
  inUse: Pick<AiSettings, "maxTokens" | "model" | "provider">;
  provider: ReturnType<typeof useAiProvider>;
}

export const AiProviderCard = ({ inUse, provider }: AiProviderCardProps) => {
  const { i18n, t } = useTranslation();
  const text = (key: string, values?: Record<string, unknown>) => t(`aiSettings.provider.${key}`, values);
  const { settings, ...commands } = provider;
  // `null` là máy chủ bản cũ, chưa cho chọn dịch vụ.
  const isReadOnly = settings.data === null;

  const facts = [
    ...(inUse.provider ? [{ children: inUse.model ?? text("noModel"), key: "model", label: text("modelInUse") }] : []),
    ...(isReadOnly ? [{ children: text("keyHidden"), key: "key", label: text("key") }] : []),
    {
      children: text("tokens", { value: inUse.maxTokens.toLocaleString(toIntlLocale(i18n.language)) }),
      key: "length",
      label: text("length"),
    },
  ];
  const renderChoice = () => {
    if (settings.data) return <AiProviderForm {...commands} settings={settings.data} />;
    if (isReadOnly) return null;
    if (settings.error) {
      return (
        <QueryErrorState
          description={apiErrorText(settings.error, t, text("error"))}
          onRetry={() => void settings.refetch()}
          retrying={settings.isFetching}
        />
      );
    }
    return <Skeleton active paragraph={{ rows: 5 }} />;
  };

  return (
    <Card
      className="ai-settings__card"
      extra={
        <StatusTag
          label={inUse.provider ? text("using", { name: inUse.provider }) : text("none")}
          tone={inUse.provider ? "success" : "neutral"}
        />
      }
      title={text("title")}
    >
      <Flex gap={16} vertical>
        {inUse.provider ? null : <Alert description={text("offPaused")} message={text("offRunning")} showIcon type="info" />}
        <Descriptions className="resource-detail-view" column={1} items={facts} size="small" />
        {renderChoice()}
      </Flex>
    </Card>
  );
};
