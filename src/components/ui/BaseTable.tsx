/**
 * BaseTable — bảng dùng chung cho mọi màn danh sách.
 *
 * Triết lý UX:
 * - Đang tải (loading/isFetching): không unmount hay thay bảng bằng spinner tròn;
 *   chỉ uỷ quyền cho tableProps.loading của antd Table (tránh giật layout khi phân trang/đổi filter).
 *   Khung bao ngoài giữ min-height khi đang tải để không co giật diện tích giao diện.
 * - Rỗng: giữ nguyên hàng header; nội dung rỗng hiển thị trong thân bảng qua
 *   locale.emptyText với component EmptyState (phân biệt rỗng thường vs rỗng do bộ lọc).
 * - Lỗi: khi queryResult.error có giá trị, thay bảng bằng QueryErrorState (mô tả lỗi +
 *   nút Thử lại gọi refetch, disabled khi đang isFetching).
 */

import type { BaseRecord } from "@refinedev/core";
import { ConfigProvider, Grid, Table, Tooltip } from "antd";
import type { TableProps } from "antd";
import type { ColumnsType, ColumnType } from "antd/es/table";
import { memo, useMemo, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { QueryErrorState } from "@/components/ui/ErrorStates";
import {
  normalizePage,
  normalizePageSize,
} from "@/utils/http/querySerializer";
import { ApiHttpError } from "@/lib/httpError";
import { resolveApiErrorMessage } from "@/utils/http/errorMessages";
import { isPlainRowClick } from "@/utils/crud/rowClick";
import "./BaseTable.scss";
import { useShellTableLayout } from "@/hooks/crud/useShellTableLayout";
import { createListPaginationConfig } from "@/constants/pagination";

/**
 * Phần của kết quả query mà bảng cần. Khai hẹp thay vì nhận cả `QueryObserverResult`
 * để test dựng được trạng thái mà không phải bịa cả một observer.
 */
export interface BaseTableQueryResult {
  data?: unknown;
  error?: unknown;
  isFetching?: boolean;
  refetch?: () => void;
}

export interface BaseTableProps<TData extends BaseRecord> {
  columns: ColumnsType<TData>;
  /** Bấm vào chỗ trống của dòng. Bàn phím dùng nút trong dòng, nên dòng không cần nhận focus. */
  onRowClick?: (record: TData) => void;
  /** Kết quả của `useTable`/`useList` đứng sau bảng này. */
  queryResult: BaseTableQueryResult;
  /** `tableProps` từ `useTable` — nguồn của `dataSource`, `loading`, `pagination`. */
  tableProps: TableProps<TData>;
  /** Mặc định `"id"`: mọi resource trong hệ thống đều có khoá này. */
  rowKey?: string;
  /** Nút hành động phụ (thường là nút Tạo) hiện trên trạng thái rỗng khi có quyền. */
  emptyAction?: ReactNode;
  /** Nội dung khi không có dòng nào. Mặc định là trạng thái rỗng dùng chung. */
  emptyText?: ReactNode;
  /** Mặc định cuộn ngang khi cột không vừa, thay vì bóp cột lại cho vừa. */
  scroll?: TableProps<TData>["scroll"];
  /** Cờ báo hiệu bảng đang lọc dữ liệu, để hiển thị EmptyState phù hợp. */
  isFiltered?: boolean;
  /** Callback xóa bộ lọc khi EmptyState hiển thị trạng thái lọc không có kết quả. */
  onResetFilters?: () => void;
  /** Chiều cao tối thiểu của khung bảng khi tải để tránh co giật layout. */
  minHeight?: number | string;
  /** Cấu hình sticky header khi cuộn dọc. Mặc định { offsetHeader: 0 }. */
  sticky?: boolean | TableProps<TData>["sticky"];
  /** Tên lớp CSS tùy biến. */
  className?: string;
  /** Dùng vùng còn lại trong shell cho bảng danh sách cấp trang. */
  fitToShell?: boolean;
}

const TABLE_THEME = {
  components: {
    Table: {
      headerBg: "var(--color-bg-subtle)",
      headerColor: "var(--color-text-secondary)",
      headerSplitColor: "transparent",
      headerBorderRadius: 0,
      borderColor: "var(--color-border-secondary)",
      rowHoverBg: "var(--color-bg-hover)",
      rowSelectedBg: "var(--color-primary-light)",
      rowSelectedHoverBg: "var(--color-primary-light-hover)",
      cellPaddingBlock: 10,
      cellPaddingInline: 16,
      fontSize: 13,
      fontWeightStrong: 600,
    },
    Pagination: {
      fontSize: 13,
      itemSize: 28,
    },
  },
};

const SKELETON_ROW_COUNT = 8;

const isStatusColumn = <TData extends BaseRecord>(column: ColumnType<TData>) => {
  const key = String(column.key ?? column.dataIndex ?? "").toLowerCase();
  return key === "status" || key.endsWith("status") || key === "availability";
};

const renderSkeletonCell = <TData extends BaseRecord>(column: ColumnType<TData>) => {
  const keyStr = String(column.key ?? column.dataIndex ?? "");
  if (keyStr === "actions") {
    return <span aria-hidden className="base-table-skeleton__icon" />;
  }
  if (isStatusColumn(column)) {
    return <span aria-hidden className="base-table-skeleton__pill" />;
  }
  const right = column.align === "right";
  return (
    <div aria-hidden className={`base-table-skeleton__lines${right ? " base-table-skeleton__lines--right" : ""}`}>
      <span className="base-table-skeleton__bar base-table-skeleton__bar--main" />
      <span className="base-table-skeleton__bar base-table-skeleton__bar--sub" />
    </div>
  );
};

const BaseTableComponent = <TData extends BaseRecord>({
  columns,
  emptyAction,
  emptyText,
  isFiltered = false,
  minHeight = 360,
  onResetFilters,
  onRowClick,
  queryResult,
  rowKey = "id",
  scroll = { x: "max-content" },
  sticky,
  tableProps,
  className,
  fitToShell = false,
}: BaseTableProps<TData>) => {
  const { t } = useTranslation();
  const { error, isFetching, refetch } = queryResult;
  const screens = Grid.useBreakpoint();
  const isMobile = screens.md === false;
  const { wrapperRef, layout } = useShellTableLayout(fitToShell && !error);

  // 2. Tinh chỉnh columns: căn lề, fixed actions bên phải, ellipsis tooltip
  const processedColumns = useMemo(() => {
    return columns.map((col, idx) => {
      if ("children" in col && Array.isArray(col.children)) {
        return col;
      }

      const column = { ...col } as ColumnType<TData>;
      const keyStr = String(column.key ?? column.dataIndex ?? "");
      const isActions = keyStr === "actions";

      // Cột actions: cố định bên phải, căn giữa, chiều rộng ổn định
      if (isActions) {
        return {
          fixed: column.fixed ?? ("right" as const),
          align: column.align ?? ("center" as const),
          width: column.width ?? 130,
          ...column,
        };
      }

      // Cột đầu tiên (khi có từ 3 cột trở lên): chỉ tự động cố định bên trái trên desktop
      if (idx === 0 && columns.length >= 3 && column.fixed === undefined && !isMobile) {
        column.fixed = "left";
        column.width = column.width ?? 140;
      }

      // Cột số tự động căn phải
      const dataIndexStr = typeof column.dataIndex === "string" ? column.dataIndex : "";
      const isNumeric =
        column.align === "right" ||
        /(?:amount|price|cost|total|capacity|vehicleCapacity|count|quantity|weight|distance|mileage|rate|balance|fee|hours)/i.test(
          dataIndexStr,
        );

      if (isNumeric && !column.align) {
        column.align = "right";
      }

      // Ellipsis text với tooltip cho các cột không có custom render
      if (!column.render && !isActions) {
        column.render = (value: unknown) => {
          if (value === null || value === undefined || value === "") {
            return "—";
          }
          const text = String(value);
          return (
            <Tooltip placement="topLeft" title={text}>
              <span className="base-table-cell-ellipsis">{text}</span>
            </Tooltip>
          );
        };
      }

      return column;
    });
  }, [columns, isMobile]);

  // Cuộn ngang mặc định x: max-content nếu không được cấu hình tường minh
  const resolvedScroll = useMemo(() => {
    if (!scroll) {
      return { x: "max-content" };
    }
    return {
      x: scroll.x ?? "max-content",
      ...(layout ? { y: layout.bodyHeight } : {}),
      ...scroll,
    };
  }, [scroll, layout]);

  // 3. Phân trang gọn gàng, hỗ trợ chế độ compact trên mobile
  const processedPagination = useMemo(() => {
    if (tableProps.pagination === false) {
      return false;
    }

    const paginationObj =
      typeof tableProps.pagination === "object" && tableProps.pagination !== null
        ? tableProps.pagination
        : {};

    const total = paginationObj.total ?? 0;

    return {
      size: "small" as const,
      responsive: true,
      showLessItems: true,
      showQuickJumper: isMobile ? false : (paginationObj.showQuickJumper ?? total > 50),
      ...paginationObj,
      ...createListPaginationConfig(t),
      showSizeChanger: isMobile ? false : (paginationObj.showSizeChanger ?? true),
      // The URL may contain zero/NaN even when the API serializer sends valid numbers.
      // Preserve uncontrolled local tables; adding current=1 would freeze their navigation.
      ...(paginationObj.current !== undefined ? { current: Math.max(1, normalizePage(paginationObj.current)) } : {}),
      ...(paginationObj.defaultCurrent !== undefined ? { defaultCurrent: Math.max(1, normalizePage(paginationObj.defaultCurrent)) } : {}),
      pageSize: normalizePageSize(paginationObj.pageSize),
      ...(paginationObj.onChange !== undefined
        ? {
            onChange: (page: number, pageSize: number) => {
              paginationObj.onChange?.(Math.max(1, page || 1), pageSize);
            },
          }
        : {}),
    };
  }, [tableProps.pagination, isMobile, t]);

  // 4. Trạng thái rỗng: giữ header, phân biệt rỗng thường vs rỗng do bộ lọc
  const resolvedEmptyText = useMemo(() => {
    if (emptyText !== undefined) {
      return emptyText;
    }
    return <EmptyState action={emptyAction} isFiltered={isFiltered} onResetFilters={onResetFilters} />;
  }, [emptyAction, emptyText, isFiltered, onResetFilters]);

  const isLoading = Boolean(tableProps.loading || isFetching);
  const hasRows = Boolean(tableProps.dataSource && tableProps.dataSource.length > 0);
  const isInitialLoading = isLoading && !hasRows;
  const isRefetching = isLoading && hasRows;

  // Lần tải đầu: 8 dòng khung xám đúng hình của cột thay cho vòng xoay.
  const skeletonColumns = useMemo(() => {
    if (!isInitialLoading) return processedColumns;
    return processedColumns.map((col) => {
      if ("children" in col && Array.isArray(col.children)) return col;
      const column = col as ColumnType<TData>;
      return {
        ...column,
        render: () => renderSkeletonCell(column),
      };
    });
  }, [isInitialLoading, processedColumns]);

  const skeletonData = useMemo(
    () =>
      Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => ({
        [rowKey]: `__skeleton-row-${index}`,
      })) as unknown as TData[],
    [rowKey],
  );

  // 1. Nhánh lỗi: thay hẳn bảng bằng QueryErrorState
  if (error !== undefined && error !== null) {
    const description = error instanceof ApiHttpError ? resolveApiErrorMessage(error.code, error.params, error.message, t)
      : error instanceof Error ? error.message : undefined;

    return (
      <QueryErrorState
        {...(description === undefined ? {} : { description })}
        {...(refetch ? { onRetry: () => refetch() } : {})}
        {...(isFetching === undefined ? {} : { retrying: isFetching })}
      />
    );
  }

  const handleTableChange: TableProps<TData>["onChange"] = (pagination, filters, sorter, extra) => {
    const safePagination = pagination
      ? {
          ...pagination,
          current: pagination.current !== undefined ? Math.max(1, pagination.current) : 1,
        }
      : pagination;
    tableProps.onChange?.(safePagination, filters, sorter, extra);
  };

  return (
    <ConfigProvider theme={TABLE_THEME}>
      <div
        aria-busy={isLoading || undefined}
        ref={wrapperRef}
        className={`base-table-wrapper ${layout ? "base-table-wrapper--fit-shell" : ""} ${isLoading ? "base-table-wrapper--loading" : ""} ${isRefetching ? "base-table-wrapper--refetching" : ""} ${className ?? ""}`.trim()}
        style={layout ? { height: layout.height, minHeight: 0 } : { minHeight: isLoading ? minHeight : undefined }}
      >
        <Table<TData>
          {...tableProps}
          columns={skeletonColumns}
          dataSource={isInitialLoading ? skeletonData : tableProps.dataSource}
          loading={false}
          locale={{
            emptyText: resolvedEmptyText,
          }}
          onChange={handleTableChange}
          {...(onRowClick && !isInitialLoading
            ? {
                onRow: (record: TData) => ({
                  className: "base-table-row--clickable",
                  onClick: (event: MouseEvent<HTMLElement>) => {
                    if (isPlainRowClick(event)) onRowClick(record);
                  },
                }),
              }
            : isInitialLoading
              ? { onRow: () => ({ className: "base-table-skeleton-row" }) }
              : {})}
          pagination={isInitialLoading ? false : processedPagination}
          rowKey={rowKey}
          scroll={resolvedScroll}
          {...(sticky !== undefined ? { sticky } : {})}
        />
      </div>
    </ConfigProvider>
  );
};

export const BaseTable = memo(BaseTableComponent) as typeof BaseTableComponent;
