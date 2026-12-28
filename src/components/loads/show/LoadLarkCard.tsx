/** Đơn đã sang Lark Base chưa, và nút đồng bộ. Nơi gọi chỉ hiện thẻ khi người dùng có quyền. */
import { SyncOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Flex, Popconfirm, Skeleton, Typography } from "antd";
import { useTranslation } from "react-i18next";

import { StatusTag } from "@/components/ui/StatusTag";
import { useLoadLarkSync } from "@/hooks/lark-base/useLoadLarkSync";
import type { StatusTone } from "@/types/status.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { toIntlLocale } from "@/utils/formatters/intlLocale";

const STATES: Record<string, { label: string; tone: StatusTone }> = {
  NOT_SYNCED: { label: "larkBase.notSynced", tone: "neutral" },
  PENDING: { label: "larkBase.pending", tone: "processing" },
  SYNCED: { label: "larkBase.synced", tone: "success" },
  ERROR: { label: "larkBase.error", tone: "error" },
  CONFLICT: { label: "larkBase.conflict", tone: "warning" },
  MISSING: { label: "larkBase.missing", tone: "warning" },
};

export function LoadLarkCard({ loadId }: { loadId: string }) {
  const { i18n, t } = useTranslation();
  const { mutation, query, sync } = useLoadLarkSync(loadId);
  const status = query.data;
  const state = status ? STATES[status.state] : undefined;
  const push = (recreate: boolean) => void sync(recreate).catch(() => undefined);

  return (
    <Card
      data-testid="load-lark"
      extra={status ? <StatusTag label={state ? t(state.label) : status.state} tone={state?.tone ?? "neutral"} /> : null}
      id="load-lark-base"
      title="Lark Base"
    >
      <Flex align="flex-start" gap={12} vertical>
        {query.isLoading ? <Skeleton active paragraph={{ rows: 1 }} title={false} /> : null}
        {query.isError ? (
          <Alert
            action={<Button onClick={() => void query.refetch()} size="small">{t("actions.retry")}</Button>}
            message={apiErrorText(query.error, t, t("larkBase.noData"))}
            showIcon
            style={{ width: "100%" }}
            type="error"
          />
        ) : null}
        {mutation.isError ? (
          <Alert message={apiErrorText(mutation.error, t, t("larkBase.error"))} showIcon style={{ width: "100%" }} type="error" />
        ) : null}
        {status?.lastError ? (
          <Alert message={status.lastError} showIcon style={{ width: "100%" }} type={status.state === "CONFLICT" ? "warning" : "error"} />
        ) : null}
        {status?.lastSyncedAt ? (
          <Typography.Text type="secondary">
            {t("larkBase.lastSynced")}: {formatDateTime(status.lastSyncedAt, { locale: toIntlLocale(i18n.language) })}
          </Typography.Text>
        ) : null}
        {status?.state === "MISSING" ? (
          <Popconfirm onConfirm={() => push(true)} title={t("larkBase.recreateConfirm")}>
            <Button icon={<SyncOutlined />} loading={mutation.isLoading}>{t("larkBase.recreate")}</Button>
          </Popconfirm>
        ) : (
          <Button disabled={!status} icon={<SyncOutlined />} loading={mutation.isLoading} onClick={() => push(false)}>
            {t("larkBase.push")}
          </Button>
        )}
      </Flex>
    </Card>
  );
}
