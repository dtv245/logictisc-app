import { Alert, Card, Empty, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { useCan, useCustom } from "@refinedev/core";
import { StatusTag } from "@/components/ui/StatusTag";
import type { StatusTone } from "@/types/status.types";
import type { ApiError, PagedResponse } from "@/types/api.types";
import type { Container } from "@/types/containers/container.types";
import { createListPaginationConfig, DEFAULT_LIST_PAGE_SIZE } from "@/constants/pagination";
import { normalizePage, normalizePageSize } from "@/utils/querySerializer";

export interface TerminalContainersTabProps {
  terminalId: string;
}

/**
 * BE-032 verified at `logictics_api` `2328e76`:
 * `GET /api/containers?currentTerminalId=&page=&pageSize=&orderBy=&descending=`
 * returns `PagedResponse<ContainerView>` (read-only). Authorization matches
 * `/api/terminals/**` exactly: ADMIN, ACCOUNTANT, DISPATCHER.
 */
export const CONTAINER_CONTRACT_CONFIRMED = true;

const containerStatusToneMap: Record<string, StatusTone> = {
  available: "success",
  loaded: "success",
  empty: "neutral",
  in_transit: "moving",
  booked: "processing",
  delivered: "success",
  returned: "neutral",
  maintenance: "warning",
};

/**
 * TerminalContainersTab — Tab hiển thị danh sách các container đang lưu bãi tại Terminal.
 * Gọi API `GET /api/containers?currentTerminalId={terminalId}`.
 */
export const TerminalContainersTab = ({ terminalId }: TerminalContainersTabProps) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const savedTerminalId = searchParams.get("terminalContainersTerminalId");
  const current = savedTerminalId === terminalId
    ? normalizePage(Number(searchParams.get("terminalContainersPage")))
    : 1;
  const pageSize = normalizePageSize(Number(
    savedTerminalId === terminalId ? searchParams.get("terminalContainersPageSize") : DEFAULT_LIST_PAGE_SIZE,
  ));
  // Authorization mirrors the backend: /api/containers uses exactly the same
  // ADMIN/ACCOUNTANT/DISPATCHER grant as /api/terminals/**. A USER without that
  // grant must not issue a request that is guaranteed to return 403.
  const access = useCan({ resource: "terminals", action: "list" });
  const canReadContainers = access.data?.can === true;

  // Server-side pagination: page/pageSize are sent to the backend, and the
  // table total comes from `totalItems` — never from the current page length.
  const { data, isFetching, isError, error } = useCustom<
    PagedResponse<Container>,
    ApiError
  >({
    url: "/api/containers",
    method: "get",
    config: {
      query: {
        currentTerminalId: terminalId,
        page: current,
        pageSize,
        orderBy: "number",
        descending: false,
      },
    },
    queryOptions: {
      enabled: canReadContainers && CONTAINER_CONTRACT_CONFIRMED && Boolean(terminalId),
      retry: 1,
    },
    errorNotification: false,
  });

  const page = data?.data;
  const containers: Container[] = page?.items ?? [];
  const totalItems =
    typeof page?.totalItems === "number" ? page.totalItems : containers.length;

  const columns: ColumnsType<Container> = useMemo(() => [
    {
      title: "Mã số Container",
      dataIndex: "number",
      key: "number",
      width: 170,
      render: (value: unknown) => {
        if (!value) return <span className="table-cell-empty">—</span>;
        return (
          <span className="table-number-link table-mono-cell tabular-nums">
            {String(value)}
          </span>
        );
      },
    },
    {
      title: "Loại ISO",
      dataIndex: "isoType",
      key: "isoType",
      width: 120,
      render: (value: unknown) => (value ? <Tag color="blue">{String(value)}</Tag> : "—"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 150,
      render: (status: unknown) => {
        const val = String(status ?? "");
        if (!val) return "—";
        const tone = containerStatusToneMap[val.toLowerCase()] ?? "neutral";
        return <StatusTag label={val} tone={tone} />;
      },
    },
    {
      title: "Tải trọng (Gross Weight)",
      dataIndex: "grossWeight",
      key: "grossWeight",
      align: "right",
      width: 160,
      render: (value: unknown) => {
        if (value === null || value === undefined || value === "") return "—";
        return (
          <span className="tabular-nums">
            {Number(value).toLocaleString("vi-VN")} kg
          </span>
        );
      },
    },
    {
      title: "Số chì (Seal)",
      dataIndex: "sealNumber",
      key: "sealNumber",
      width: 140,
      render: (value: unknown) => (value ? <span className="table-mono-cell">{String(value)}</span> : "—"),
    },
    {
      title: "Ghi chú",
      dataIndex: "notes",
      key: "notes",
      ellipsis: true,
      render: (value: unknown) => String(value || "—"),
    },
  ], []);

  if (!access.isLoading && !canReadContainers) {
    return (
      <Card variant="borderless" style={{ marginTop: 16 }}>
        <Alert
          type="warning"
          showIcon
          message="Thông tin Container tại bến"
          description={t("errors.forbidden", {
            defaultValue: "You do not have permission to access this page.",
          })}
        />
      </Card>
    );
  }

  if (isError) {
    return (
      <Card variant="borderless" style={{ marginTop: 16 }}>
        <Alert
          type="info"
          showIcon
          message="Không tải được danh sách Container tại bến"
          description={
            <div>
              <Typography.Paragraph style={{ margin: 0 }}>
                Yêu cầu tra cứu container theo bến bãi (
                <code>GET /api/containers?currentTerminalId={terminalId}</code>) không thành công.
                Đây không phải là danh sách rỗng; hãy thử lại hoặc kiểm tra quyền truy cập.
              </Typography.Paragraph>
              {error?.message && (
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  Chi tiết: {error.message}
                </Typography.Text>
              )}
            </div>
          }
        />
      </Card>
    );
  }

  return (
    <Card
      variant="borderless"
      style={{
        marginTop: 16,
        borderRadius: 8,
        boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.03)",
      }}
      title="Danh sách Container đang lưu bãi"
    >
      <Table<Container>
        rowKey="id"
        loading={isFetching}
        columns={columns}
        dataSource={containers}
        pagination={{
          current,
          pageSize,
          total: totalItems,
          ...createListPaginationConfig(t),
          onChange: (nextPage, nextPageSize) => {
            const params = new URLSearchParams(searchParams);
            params.set("terminalContainersTerminalId", terminalId);
            params.set("terminalContainersPage", String(nextPageSize === pageSize ? nextPage : 1));
            params.set("terminalContainersPageSize", String(nextPageSize));
            setSearchParams(params);
          },
        }}
        locale={{
          emptyText: (
            <Empty
              description="Hiện không có container nào đang lưu bãi tại bến này"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          ),
        }}
      />
    </Card>
  );
};
