import type { BaseRecord, CrudFilter } from "@refinedev/core";
import { useCan, useShow } from "@refinedev/core";
import { Button, Space, Tooltip, type TableProps } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { translateOptional } from "@/locales";

import type { ApiError } from "@/types/api.types";
import { useEntityFilters } from "@/hooks/useEntityFilters";
import { BaseTable } from "@/components/ui/BaseTable";
import { resolveAsyncState } from "@/utils/asyncStateModel";
import { AsyncStateView } from "@/components/ui/AsyncState";
import { RefreshButton } from "@/components/crud/RefreshButton";
import { ResourceListToolbar } from "@/components/crud/ResourceListToolbar";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { ResourceEditModal } from "@/components/crud/ResourceEditModal";
import { ResourceModalFrame } from "@/components/crud/ResourceModalFrame";
import { ResourceActionContext } from "@/components/crud/ResourceActionContext";
import { ResourceDetailView } from "@/components/crud/ResourceDetailView";
import { ResourceStatusTabs } from "@/components/crud/ResourceStatusTabs";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusTag } from "@/components/ui/StatusTag";
import { statusTone } from "@/utils/statusTone";
import {
  isEditableResourceName,
  resourceFormDefinitions,
} from "@/lib/crud/resourceForms";
import { findNavTrail } from "@/config/navigation";
import { useLocalizedColumns } from "@/hooks/useLocalizedColumns";
import { DEFAULT_LIST_PAGE, DEFAULT_LIST_PAGE_SIZE, normalizePage, normalizePageSize } from "@/utils/querySerializer";
import { TableDataContext } from "@/components/crud/TableDataContext";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { statusOptionKey } from "@/utils/statusMatch";
import { isLoadEditable } from "@/utils/loads/loadMutability";
import { isPaymentEditable } from "@/utils/payments/paymentMutability";

interface ResourceListPageProps<TData extends BaseRecord> {
  columns: ColumnsType<TData>;
  resource: string;
  headerButtons?: ReactNode | ((props: { defaultButtons: ReactNode }) => ReactNode);
  /** Bộ lọc khởi tạo của bảng (ví dụ lọc chuyến theo xe từ `?truck=`). */
  initialFilters?: CrudFilter[];
  /** Màn có form riêng thì mở trang sửa ở đây thay cho popup sửa dựng từ định nghĩa trường. */
  onEdit?: (id: string | number) => void;
}

export const ResourceListPage = <TData extends BaseRecord>({
  columns,
  resource,
  headerButtons,
  initialFilters,
  onEdit,
}: ResourceListPageProps<TData>) => {
  const { i18n, t } = useTranslation();
  const localizedColumns = useLocalizedColumns(columns);

  const capabilities = getResourceCapabilities(resource);
  const { data: createPermission } = useCan({
    action: "create",
    resource,
    queryOptions: { enabled: capabilities.create },
  });
  const canCreate = capabilities.create && createPermission?.can === true;

  const {
    filters,
    current,
    pageSize,
    setCurrent,
    setPageSize,
    setFilters,
    tableProps,
    tableQueryResult,
  } = usePaginatedTable<TData, ApiError>({
    pagination: { current: DEFAULT_LIST_PAGE, pageSize: DEFAULT_LIST_PAGE_SIZE },
    resource,
    filters: { initial: initialFilters },
  });

  const safeCurrent = Math.max(1, normalizePage(current));
  const safePageSize = normalizePageSize(pageSize);

  const safeSetCurrent = useCallback(
    (page: number | ((prev: number) => number)) => {
      if (typeof page === "function") {
        setCurrent((prev) => Math.max(1, page(prev) || 1));
      } else {
        setCurrent(Math.max(1, page || 1));
      }
    },
    [setCurrent],
  );

  // Refine synchronizes these values with the browser URL. Repair malformed URL
  // state so navigation, Table render and API requests all use the same numbers.
  useEffect(() => {
    if (current !== undefined && !Object.is(current, safeCurrent)) safeSetCurrent(safeCurrent);
    if (pageSize !== undefined && !Object.is(pageSize, safePageSize)) setPageSize(safePageSize);
  }, [current, pageSize, safeCurrent, safePageSize, safeSetCurrent, setPageSize]);

  const entityFilters = useEntityFilters(resource, {
    filters,
    setCurrent: safeSetCurrent,
    setFilters,
  });

  const [editId, setEditId] = useState<string | number | null>(null);

  const { queryResult: showQueryResult, showId, setShowId } = useShow<BaseRecord, ApiError>({
    resource,
  });

  const isEditable = isEditableResourceName(resource);
  const definition = isEditable ? resourceFormDefinitions[resource] : null;

  const resourceLabel = t(`resources.${resource}`);
  // Tên trang trùng với tên mục trong menu; resource ngoài menu dùng tên riêng của nó.
  const navTrail = findNavTrail(resource)?.map((key) => t(key));

  // Trạng thái có danh sách giá trị thì thành tab trên thẻ bảng, không nằm trong thẻ lọc nữa.
  const statusControl = entityFilters.controls.find(
    (control) => control.field === "status" && control.options,
  );
  const filterControls = entityFilters.controls.filter((control) => control !== statusControl);
  const statusColumn = columns.find(
    (column) => "dataIndex" in column && column.dataIndex === "status",
  ) as { statusLabel?: (status: string, translate: typeof t) => string } | undefined;
  const statusLabelOf = (status: string) =>
    statusColumn?.statusLabel?.(status, t)
    ?? translateOptional(i18n, (key) => t(key), statusOptionKey(status), status);
  const refreshButton = (
    <RefreshButton
      isFetching={tableQueryResult.isFetching}
      onClick={() => void tableQueryResult.refetch()}
    />
  );

  const showEdit = useCallback(
    (id: string | number) => (onEdit ? onEdit(id) : setEditId(id)),
    [onEdit],
  );
  const showView = useCallback((id: string | number) => setShowId(id), [setShowId]);
  const actionContext = useMemo(
    () => ({ showEdit, showView }),
    [showEdit, showView],
  );

  // Modal xem chi tiết là một query riêng, nên nó có đủ bốn trạng thái và dùng thẳng
  // mô hình chung. Trước đây nhánh lỗi bị bỏ sót: fetch hỏng thì modal render form
  // với `initialValues` undefined — trông y hệt một bản ghi rỗng.
  //
  // `isEmpty: () => false` vì `resolveAsyncState` đã chặn `data === undefined` trước
  // khi gọi `isEmpty`; bản ghi tải xong thì luôn render được form. "Rỗng" ở đây chỉ
  // xảy ra khi server không trả về bản ghi nào.
  const showState = resolveAsyncState<BaseRecord>({
    data: showQueryResult?.data?.data,
    error: showQueryResult?.error,
    isEmpty: () => false,
    isLoading: showQueryResult?.isFetching ?? false,
  });

  // Không có popup tạo mới mặc định.
  // Mỗi màn CRUD truyền popup tạo mới riêng qua `headerButtons`, tôn trọng `canCreate`.
  const defaultCreateButton = null;

  const resolvedHeaderButtons =
    headerButtons !== undefined
      ? typeof headerButtons === "function"
        ? canCreate
          ? headerButtons({ defaultButtons: defaultCreateButton })
          : null
        : headerButtons
      : defaultCreateButton;

  const safeTableProps: TableProps<TData> = useMemo(() => {
    if (tableProps.pagination === false) {
      return { ...tableProps, pagination: false };
    }
    if (typeof tableProps.pagination === "object" && tableProps.pagination !== null) {
      return {
        ...tableProps,
        pagination: {
          ...tableProps.pagination,
          current: Math.max(1, tableProps.pagination.current ?? 1),
        },
      };
    }
    return {
      ...tableProps,
      pagination: tableProps.pagination ? {} : false,
    };
  }, [tableProps]);

  return (
    <ResourceActionContext.Provider value={actionContext}>
      <div className="resource-list-page">
        <PageHeader
          breadcrumb={navTrail}
          extra={resolvedHeaderButtons}
          showTitle
          title={navTrail?.at(-1) ?? resourceLabel}
        />

        {filterControls.length > 0 ? (
          <ResourceListToolbar
            controls={filterControls}
            filterValues={entityFilters.value}
            onFilterChange={entityFilters.setFilter}
            onFilterReset={entityFilters.reset}
            resource={resource}
          />
        ) : null}

        <div className="resource-list-card">
          {statusControl?.options ? (
            <ResourceStatusTabs
              extra={refreshButton}
              labelOf={statusLabelOf}
              onChange={(status) => entityFilters.setFilter(statusControl.field, status)}
              statuses={statusControl.options}
              value={entityFilters.value[statusControl.field]}
            />
          ) : (
            <div className="resource-list-card__bar">{refreshButton}</div>
          )}

          {/* Việc xử lý lỗi/đang tải/rỗng của bảng nằm trong `BaseTable` — xem chú thích
              ở đó để biết vì sao chỉ nhánh lỗi mới thay hẳn bảng. */}
          <TableDataContext.Provider value={(safeTableProps.dataSource as unknown as BaseRecord[]) ?? []}>
            <BaseTable<TData>
              fitToShell
              columns={localizedColumns}
              isFiltered={Object.values(entityFilters.value).some(Boolean)}
              onResetFilters={entityFilters.reset}
              queryResult={{
                error: tableQueryResult.error,
                isFetching: tableQueryResult.isFetching,
                refetch: tableQueryResult.refetch,
              }}
              tableProps={safeTableProps}
            />
          </TableDataContext.Provider>
        </div>
      </div>

      {isEditable && capabilities.edit && !onEdit && (
        <ResourceEditModal
          id={editId}
          onClose={() => setEditId(null)}
          resource={resource}
          visible={Boolean(editId)}
        />
      )}

      {Boolean(showId) && (
        <ResourceModalFrame
          className="resource-view-modal"
          destroyOnHidden
          footer={
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, width: "100%", flexWrap: "wrap" }}>
              <Button onClick={() => setShowId(undefined)}>
                {t("actions.cancel", "Đóng")}
              </Button>
              {capabilities.edit && isEditable
                && (resource !== "loads" || isLoadEditable(showQueryResult?.data?.data))
                && (resource !== "payments" || isPaymentEditable(showQueryResult?.data?.data)) && (
                <Button
                  type="primary"
                  onClick={() => {
                    const idToEdit = showId;
                    setShowId(undefined);
                    if (idToEdit) {
                      showEdit(idToEdit);
                    }
                  }}
                >
                  {t("actions.edit", "Sửa")}
                </Button>
              )}
            </div>
          }
          formId="view-resource-modal"
          maskClosable={true}
          onCancel={() => setShowId(undefined)}
          open={!!showId}
          title={
            <Space align="center" wrap>
              <span>{t("crud.viewTitle", { resource: resourceLabel })}</span>
              {showQueryResult?.data?.data && (
                <>
                  {(showQueryResult.data.data.number || showQueryResult.data.data.name) && (
                    <Tooltip
                      title={`#${String(showQueryResult.data.data.number || showQueryResult.data.data.name)}`}
                    >
                      <span
                        className="table-cell-ellipsis"
                        style={{
                          color: "rgba(0, 0, 0, 0.45)",
                          fontWeight: "normal",
                          maxWidth: 320,
                          verticalAlign: "bottom",
                        }}
                      >
                        #{String(showQueryResult.data.data.number || showQueryResult.data.data.name)}
                      </span>
                    </Tooltip>
                  )}
                  {showQueryResult.data.data.status && (
                    <StatusTag
                      label={translateOptional(
                        i18n,
                        (key) => t(key),
                        statusOptionKey(showQueryResult.data.data.status),
                        String(showQueryResult.data.data.status),
                      )}
                      tone={statusTone(showQueryResult.data.data.status, resource)}
                    />
                  )}
                </>
              )}
            </Space>
          }
          width={860}
        >
          <AsyncStateView
            onRetry={() => void showQueryResult?.refetch()}
            retrying={showQueryResult?.isFetching}
            state={showState}
          >
            {(record) => (
              <ResourceDetailView
                definition={definition ?? undefined}
                record={record}
                resource={resource}
              />
            )}
          </AsyncStateView>
        </ResourceModalFrame>
      )}
    </ResourceActionContext.Provider>
  );
};
