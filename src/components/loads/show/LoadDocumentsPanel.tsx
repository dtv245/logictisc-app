/** Lazy load-scoped documents: server pagination, identity guards and transport dates. */
import { UploadOutlined } from "@ant-design/icons";
import { useCan, useDataProvider, useList } from "@refinedev/core";
import { Button, Card, Spin } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

import { ForbiddenState } from "@/components/ui/ErrorStates";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusTag } from "@/components/ui/StatusTag";
import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { statusTone } from "@/utils/statusTone";
import { DocumentUploadModal } from "@/components/loads/show/DocumentUploadModal";
import { useLoadFormat } from "@/hooks/loads/useLoadFormat";
import { useCurrentTenant } from "@/hooks/useCurrentTenant";
import { BaseTable } from "@/components/ui/BaseTable";
import type { ApiHttpError } from "@/lib/httpError";
import type { DocumentDto } from "@/types/documents/document.dto";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";

export interface LoadDocumentsPanelProps {
  loadId: string;
}

export const LoadDocumentsPanel = ({ loadId }: LoadDocumentsPanelProps) => {
  const { t } = useTranslation();
  const { dayTime } = useLoadFormat();
  const { tenant } = useCurrentTenant();
  const access = useCan({ resource: "documents", action: "list" });
  const [current, setCurrent] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_LIST_PAGE_SIZE);
  const queryClient = useQueryClient();
  const getDataProvider = useDataProvider();
  const canRead = access.data?.can === true;
  const filters = useMemo(() => [{ field: "loadId", operator: "eq" as const, value: loadId }], [loadId]);
  const query = useList<DocumentDto, ApiHttpError>({
    resource: "documents",
    filters,
    pagination: { current, pageSize, mode: "server" },
    errorNotification: false,
    queryOptions: {
      enabled: Boolean(loadId && tenant?.tenantKey && canRead),
      queryKey: ["load-documents", tenant?.tenantKey, loadId, current, pageSize],
      keepPreviousData: true,
      staleTime: 30_000,
    },
  });

  useEffect(() => {
    const total = query.data?.total ?? 0;
    if (!query.data || !loadId || !tenant?.tenantKey || !canRead || total <= current * pageSize) return;
    const nextCurrent = current + 1;
    void queryClient.prefetchQuery(
      ["load-documents", tenant.tenantKey, loadId, nextCurrent, pageSize],
      (context) => getDataProvider().getList<DocumentDto>({
        resource: "documents",
        filters,
        pagination: { current: nextCurrent, pageSize, mode: "server" },
        hasPagination: true,
        sorters: [],
        sort: [],
        meta: { queryContext: context },
      }),
      { staleTime: 30_000 },
    );
  }, [canRead, current, filters, getDataProvider, loadId, pageSize, query.data, queryClient, tenant?.tenantKey]);

  const columns: ColumnsType<DocumentDto> = useMemo(() => [
    {
      key: "fileName",
      title: t("columns.documents.fileName"),
      width: "40%",
      render: (_, file) => <TwoLineCell main={file.fileName} sub={file.description} />,
    },
    {
      key: "type",
      title: t("columns.documents.type"),
      render: (_, { type }) => t(`documents.upload.types.${type}`, { defaultValue: type }),
    },
    {
      key: "status",
      title: t("columns.documents.status"),
      render: (_, { status }) => (
        <StatusTag label={t(`documents.status.${status}`, { defaultValue: status })} tone={statusTone(status)} />
      ),
    },
    {
      key: "capturedAt",
      title: t("loadDetail.documents.capturedAt"),
      render: (_, { capturedAt }) => (capturedAt ? dayTime(capturedAt) : "—"),
    },
  ], [dayTime, t]);

  if (access.isLoading) return <Spin />;
  if (!canRead || query.error?.statusCode === 403) return <ForbiddenState />;

  return (
    <Card
      className="table-card"
      id="load-documents"
      title={t("loadDetail.documents.title")}
      extra={
        <DocumentUploadModal
          defaultValues={{ loadId }}
          onSuccess={() => void query.refetch()}
          trigger={(show) => (
            <Button icon={<UploadOutlined />} onClick={show} data-testid="upload-document-btn">
              {t("documents.upload.button")}
            </Button>
          )}
        />
      }
      data-testid="load-documents-panel"
    >
      {query.isSuccess && (query.data.total ?? 0) === 0 ? (
        <EmptyState description={t("loadDetail.documents.empty")} />
      ) : (
        <BaseTable<DocumentDto>
          columns={columns}
          queryResult={query}
          tableProps={{
            dataSource: query.data?.data ?? [],
            loading: query.isFetching,
            pagination: (query.data?.total ?? 0) > DEFAULT_LIST_PAGE_SIZE && {
              current,
              pageSize,
              total: query.data?.total ?? 0,
              ...createListPaginationConfig(t),
              onChange: (nextCurrent, nextPageSize) => {
                setPageSize(nextPageSize);
                setCurrent(nextPageSize === pageSize ? nextCurrent : 1);
              },
            },
          }}
        />
      )}
    </Card>
  );
};
