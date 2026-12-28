/** Nhật ký đơn (GET /api/loads/{id}/timeline), việc mới nhất đứng đầu. */
import { useCustom } from "@refinedev/core";
import { Alert, Button, Card, Skeleton, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { translateOptional } from "@/locales";
import type { ApiError } from "@/types/api.types";
import type { LoadEventView, LoadTimelineResponse } from "@/types/loads/loads.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { loadStatusLabel } from "@/utils/loads/loadStatusLabel";
import { statusTone } from "@/utils/status/statusTone";

export function LoadEventsCard({ loadId }: { loadId: string }) {
  const { i18n, t } = useTranslation();
  const { dayTime } = useLoadFormat();
  const query = useCustom<LoadTimelineResponse, ApiError>({
    url: `/api/loads/${encodeURIComponent(loadId)}/timeline`,
    method: "get",
    errorNotification: false,
    queryOptions: { enabled: Boolean(loadId) },
  });

  const events = useMemo(
    () => [...(query.data?.data?.events ?? [])].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
    [query.data],
  );
  const known = (group: "sources" | "types", value: string) =>
    translateOptional(i18n, (key) => t(key), `loadDetail.events.${group}.${value.toUpperCase()}`, value);

  const columns: ColumnsType<LoadEventView> = [
    { key: "at", title: t("loadDetail.events.at"), width: 130, render: (_, event) => dayTime(event.occurredAt) },
    {
      key: "what",
      title: t("loadDetail.events.what"),
      render: (_, event) => <TwoLineCell main={known("types", event.eventType)} sub={event.note} />,
    },
    {
      key: "by",
      title: t("loadDetail.events.by"),
      width: 140,
      render: (_, event) => (event.source ? known("sources", event.source) : "—"),
    },
    {
      key: "statusAfter",
      title: t("loadDetail.events.statusAfter"),
      width: 170,
      render: (_, { newStatus }) =>
        newStatus ? <StatusTag label={loadStatusLabel(newStatus, t)} tone={statusTone(newStatus, "loads")} /> : "—",
    },
  ];

  return (
    <Card className="table-card" data-testid="load-events" id="load-events" title={t("loadDetail.events.title")}>
      {query.isLoading ? (
        <Skeleton active className="table-card__state" paragraph={{ rows: 2 }} title={false} />
      ) : query.isError ? (
        <Alert
          action={<Button onClick={() => void query.refetch()} size="small">{t("actions.retry")}</Button>}
          className="table-card__state"
          description={apiErrorText(query.error, t, t("loadDetail.events.error"))}
          message={t("loadDetail.events.error")}
          showIcon
          type="error"
        />
      ) : events.length === 0 ? (
        <EmptyState description={t("loadDetail.events.empty")} />
      ) : (
        <Table<LoadEventView>
          columns={columns}
          dataSource={events}
          pagination={false}
          rowKey="id"
          scroll={{ x: "max-content" }}
          size="middle"
        />
      )}
    </Card>
  );
}
