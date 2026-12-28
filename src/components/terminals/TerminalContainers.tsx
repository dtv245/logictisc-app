/** Container đang nằm tại một kho bãi. Trang và cỡ trang nằm trên địa chỉ để gửi link được. */
import { useCan, useCustom } from "@refinedev/core";
import { Card, Empty, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { StatusTag } from "@/components/ui/StatusTag";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import type { ApiError, PagedResponse } from "@/types/api.types";
import type { Container } from "@/types/containers/container.types";
import { apiErrorText } from "@/utils/http/apiErrorText";
import { displayValue } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import { normalizePage, normalizePageSize } from "@/utils/http/querySerializer";
import { statusTone } from "@/utils/status/statusTone";

/** Đã đối chiếu `GET /api/containers?currentTerminalId=` với backend; quyền đọc giống `/api/terminals`. */
export const CONTAINER_CONTRACT_CONFIRMED = true;

/** Antd truyền thêm bản ghi vào `render`, không để nó thành chữ thay thế của `displayValue`. */
const orDash = (value: unknown) => displayValue(value);

export const TerminalContainers = ({ terminalId }: { terminalId: string }) => {
  const { i18n, t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isSameTerminal = searchParams.get("terminalContainersTerminalId") === terminalId;
  const current = isSameTerminal ? normalizePage(Number(searchParams.get("terminalContainersPage"))) : 1;
  const pageSize = normalizePageSize(
    isSameTerminal ? Number(searchParams.get("terminalContainersPageSize")) : DEFAULT_LIST_PAGE_SIZE,
  );
  const access = useCan({ action: "list", resource: "terminals" });
  const canRead = access.data?.can === true;

  const { data, error, isError, isFetching, refetch } = useCustom<PagedResponse<Container>, ApiError>({
    config: {
      query: { currentTerminalId: terminalId, descending: false, orderBy: "number", page: current, pageSize },
    },
    errorNotification: false,
    method: "get",
    queryOptions: { enabled: canRead && CONTAINER_CONTRACT_CONFIRMED && Boolean(terminalId), retry: 1 },
    url: "/api/containers",
  });
  const containers = data?.data?.items ?? [];

  const columns: ColumnsType<Container> = useMemo(() => {
    const locale = toIntlLocale(i18n.language);
    return [
      { dataIndex: "number", title: t("terminals.containers.number"), width: 170 },
      { dataIndex: "isoType", render: orDash, title: t("terminals.containers.isoType"), width: 110 },
      {
        dataIndex: "status",
        render: (status: string | null) =>
          status ? (
            <StatusTag
              label={t(`terminals.containers.status.${status.toLowerCase()}`, { defaultValue: status })}
              tone={statusTone(status)}
            />
          ) : "—",
        title: t("terminals.containers.statusTitle"),
        width: 150,
      },
      {
        align: "right",
        dataIndex: "grossWeight",
        render: (kg: number | null) => (kg == null ? "—" : `${kg.toLocaleString(locale)} kg`),
        title: t("terminals.containers.weight"),
        width: 140,
      },
      { dataIndex: "sealNumber", render: orDash, title: t("terminals.containers.seal"), width: 140 },
      { dataIndex: "notes", render: orDash, title: t("terminals.containers.notes") },
    ];
  }, [i18n.language, t]);

  const title = t("terminals.containers.title");
  if (!access.isLoading && !canRead) {
    return <Card title={title}><ForbiddenState /></Card>;
  }
  if (isError) {
    return (
      <Card title={title}>
        <QueryErrorState
          description={apiErrorText(error, t, t("crud.loadError"))}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      </Card>
    );
  }
  return (
    <Card className="table-card" title={title}>
      <Table<Container>
        columns={columns}
        dataSource={containers}
        loading={isFetching}
        locale={{ emptyText: <Empty description={t("terminals.containers.empty")} image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        pagination={{
          ...createListPaginationConfig(t),
          current,
          hideOnSinglePage: true,
          onChange: (nextPage, nextPageSize) => {
            const params = new URLSearchParams(searchParams);
            params.set("terminalContainersTerminalId", terminalId);
            params.set("terminalContainersPage", String(nextPageSize === pageSize ? nextPage : 1));
            params.set("terminalContainersPageSize", String(nextPageSize));
            setSearchParams(params);
          },
          pageSize,
          total: data?.data?.totalItems ?? containers.length,
        }}
        rowKey="id"
        scroll={{ x: 800 }}
        size="middle"
      />
    </Card>
  );
};
