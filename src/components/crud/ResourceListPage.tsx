import type { BaseRecord, CrudFilter } from "@refinedev/core";
import { useCan } from "@refinedev/core";
import { Col, Row, type TableProps } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { translateOptional } from "@/locales";

import type { ApiError } from "@/types/api.types";
import { useEntityFilters } from "@/hooks/crud/useEntityFilters";
import { BaseTable } from "@/components/ui/BaseTable";
import { RefreshButton } from "@/components/crud/RefreshButton";
import { ResourceListToolbar } from "@/components/crud/ResourceListToolbar";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { ResourceEditModal } from "@/components/crud/ResourceEditModal";
import { ResourceActionContext } from "@/components/crud/ResourceActionContext";
import { ResourceQuickView } from "@/components/crud/ResourceQuickView";
import { ResourceStatusTabs } from "@/components/crud/ResourceStatusTabs";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  isEditableResourceName,
  resourceFormDefinitions,
} from "@/lib/crud/resourceForms";
import { findNavTrail } from "@/config/navigation";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import { useLocalizedColumns } from "@/hooks/crud/useLocalizedColumns";
import { DEFAULT_LIST_PAGE, DEFAULT_LIST_PAGE_SIZE, normalizePage, normalizePageSize } from "@/utils/http/querySerializer";
import { TableDataContext } from "@/components/crud/TableDataContext";
import { usePaginatedTable } from "@/hooks/crud/usePaginatedTable";
import { statusOptionKey } from "@/utils/status/statusMatch";
import { isLoadEditable } from "@/utils/loads/loadMutability";
import { isPaymentEditable } from "@/utils/payments/paymentMutability";

interface ResourceListPageProps<TData extends BaseRecord> {
  /** Khối bên phải bảng, ví dụ bản đồ của các bản ghi đang hiện; màn hẹp thì nằm dưới bảng. */
  aside?: (props: {
    openView: (id: string) => void;
    /** `undefined` khi đang tải lần đầu. */
    records?: readonly TData[];
    viewId?: string;
  }) => ReactNode;
  /** Tên thẻ bảng; có tên thì các nút của màn nằm trên thẻ thay vì trên đầu trang. */
  cardTitle?: string;
  columns: ColumnsType<TData>;
  resource: string;
  headerButtons?: ReactNode | ((props: { defaultButtons: ReactNode }) => ReactNode);
  /** Khối nằm dưới bảng; có khối này thì bảng cao theo số dòng thay vì lấp hết màn hình. */
  footer?: ReactNode;
  /** Danh sách chọn của các bộ lọc mà màn phải đọc từ máy chủ, theo tên bộ lọc. */
  filterOptions?: Readonly<Record<string, readonly { label: string; value: string }[]>>;
  /** Bộ lọc khởi tạo của bảng (ví dụ lọc chuyến theo xe từ `?truck=`). */
  initialFilters?: CrudFilter[];
  /** Màn có form riêng thì mở trang sửa ở đây thay cho popup sửa dựng từ định nghĩa trường. */
  onEdit?: (id: string | number) => void;
  /** Bấm vào dòng thì mở trang riêng của bản ghi thay cho ngăn xem nhanh. */
  onOpen?: (id: string | number) => void;
  /** Ngăn xem nhanh riêng của màn; bỏ trống thì dùng ngăn chung dựng từ định nghĩa trường. */
  quickView?: (props: { id?: string; onClose: () => void }) => ReactNode;
  /** Hàng ô số dưới tên trang. */
  summary?: ReactNode;
  /** Số bản ghi ghi trên từng tab, `all` là tab Tất cả. */
  tabCounts?: Readonly<Record<string, number>>;
}

export const ResourceListPage = <TData extends BaseRecord>({
  aside,
  cardTitle,
  columns,
  filterOptions,
  footer,
  resource,
  headerButtons,
  initialFilters,
  onEdit,
  onOpen,
  quickView,
  summary,
  tabCounts,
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

  const { closeView, openView, viewId } = useQuickViewParam();

  const isEditable = isEditableResourceName(resource);
  const definition = isEditable ? resourceFormDefinitions[resource] : null;

  const resourceLabel = t(`resources.${resource}`);
  // Tên trang trùng với tên mục trong menu; resource ngoài menu dùng tên riêng của nó.
  const navTrail = findNavTrail(resource)?.map((key) => t(key));

  // Trạng thái có danh sách giá trị thì thành tab trên thẻ bảng, không nằm trong thẻ lọc nữa.
  const statusControl =
    entityFilters.controls.find((control) => control.isTabs)
    ?? entityFilters.controls.find((control) => control.field === "status" && control.options);
  const filterControls = entityFilters.controls
    .filter((control) => control !== statusControl)
    .map((control) => {
      const choices = filterOptions?.[control.field];
      return choices
        ? { ...control, optionNames: Object.fromEntries(choices.map(({ label, value }) => [value, label])), options: choices.map(({ value }) => value) }
        : control;
    });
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
  const openRecord = useCallback(
    ({ id }: BaseRecord) => {
      if (id !== undefined) (onOpen ?? openView)(id);
    },
    [onOpen, openView],
  );
  const actionContext = useMemo(
    () => ({ showEdit, showView: openView }),
    [showEdit, openView],
  );

  const canEditRecord = (record: BaseRecord) =>
    isEditable
    && capabilities.edit
    && (resource !== "loads" || isLoadEditable(record))
    && (resource !== "payments" || isPaymentEditable(record));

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

  const tableCard = (
    <div className="resource-list-card">
      {statusControl?.options ? (
        <ResourceStatusTabs
          extra={refreshButton}
          counts={tabCounts}
          labelOf={(value) =>
            statusControl.optionLabels ? t(`${statusControl.optionLabels}.${value}`) : statusLabelOf(value)}
          onChange={(status) => entityFilters.setFilter(statusControl.field, status)}
          statuses={statusControl.options}
          value={entityFilters.value[statusControl.field]}
        />
      ) : (
        <div className="resource-list-card__bar">
          {cardTitle ? <h2 className="resource-list-card__title">{cardTitle}</h2> : null}
          {cardTitle ? resolvedHeaderButtons : null}
          {refreshButton}
        </div>
      )}

      {/* Việc xử lý lỗi/đang tải/rỗng của bảng nằm trong `BaseTable` — xem chú thích
          ở đó để biết vì sao chỉ nhánh lỗi mới thay hẳn bảng. */}
      <TableDataContext.Provider value={(safeTableProps.dataSource as unknown as BaseRecord[]) ?? []}>
        <BaseTable<TData>
          fitToShell={!footer}
          columns={localizedColumns}
          isFiltered={Object.values(entityFilters.value).some(Boolean)}
          onResetFilters={entityFilters.reset}
          onRowClick={openRecord}
          queryResult={{
            error: tableQueryResult.error,
            isFetching: tableQueryResult.isFetching,
            refetch: tableQueryResult.refetch,
          }}
          tableProps={safeTableProps}
        />
      </TableDataContext.Provider>
    </div>
  );

  return (
    <ResourceActionContext.Provider value={actionContext}>
      <div className="resource-list-page">
        <PageHeader
          breadcrumb={navTrail}
          extra={cardTitle ? null : resolvedHeaderButtons}
          showTitle
          title={navTrail?.at(-1) ?? resourceLabel}
        />

        {summary}

        {filterControls.length > 0 ? (
          <ResourceListToolbar
            controls={filterControls}
            filterValues={entityFilters.value}
            onFilterChange={entityFilters.setFilter}
            onFilterReset={entityFilters.reset}
            onFiltersApply={entityFilters.setFilters}
            resource={resource}
          />
        ) : null}

        {aside && !tableQueryResult.error ? (
          <Row gutter={[16, 16]}>
            <Col xl={15} xs={24}>{tableCard}</Col>
            <Col xl={9} xs={24}>
              {aside({ openView, records: safeTableProps.dataSource, viewId })}
            </Col>
          </Row>
        ) : tableCard}

        {footer}
      </div>

      {isEditable && capabilities.edit && !onEdit && (
        <ResourceEditModal
          id={editId}
          onClose={() => setEditId(null)}
          resource={resource}
          visible={Boolean(editId)}
        />
      )}

      {quickView?.({ id: viewId, onClose: closeView })}
      {quickView || onOpen ? null : (
        <ResourceQuickView
          definition={definition ?? undefined}
          id={viewId}
          isEditable={canEditRecord}
          onClose={closeView}
          onEdit={(id) => {
            // Trang sửa riêng là một địa chỉ mới, nên Quay lại sẽ về đúng ngăn đang xem.
            if (!onEdit) closeView();
            showEdit(id);
          }}
          resource={resource}
          statusLabelOf={statusLabelOf}
        />
      )}
    </ResourceActionContext.Provider>
  );
};
