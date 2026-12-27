import type { BaseRecord } from "@refinedev/core";
import type { ColumnType } from "antd/es/table";
import type { TFunction } from "i18next";

import { ActionButtons, type ExtraActionItem } from "@/components/crud/ActionButtons";
import type { StatusToneMap } from "@/types/status.types";

/** Đổi giá trị trạng thái thành chữ hiển thị. */
export type StatusLabeller = (value: string, t: TFunction) => string;

export interface ResourceColumn<TData extends BaseRecord> {
  dataIndex: Extract<keyof TData, string>;
  /** Khoá locale, không phải text hiển thị. */
  titleKey: string;
  /**
   * Giá trị của cột là enum có bản dịch trong `forms.options.*` (ví dụ `in_transit`).
   * Bật cờ này để `useLocalizedColumns` dịch giá trị lúc render.
   */
  options?: boolean;
  sorter?: boolean;
  /**
   * Cột trạng thái: dịch giá trị và bọc trong `StatusTag`.
   * Có thể là boolean hoặc truyền map status tùy biến cho resource (drivers, trailers...).
   */
  status?: boolean | StatusToneMap;
  /** Chữ riêng của cột trạng thái, khi `forms.options.*` không nói đúng nghĩa của đối tượng. */
  statusLabel?: StatusLabeller;
  /** Độ rộng cột */
  width?: number | string;
  /** Độ rộng tối thiểu của cột */
  minWidth?: number;
  /** Căn lề nội dung: text trái, số phải */
  align?: "left" | "right" | "center";
  /** Rút gọn text dài kèm Tooltip */
  ellipsis?: boolean | { showTitle?: boolean };
  /** Cột dạng số / mã số: căn phải và sử dụng tabular-nums */
  numeric?: boolean;
  render?: (value: unknown, record: TData, index: number) => React.ReactNode;
}

/** Column còn giữ `titleKey`; `ResourceListPage` dịch và bỏ khoá này trước khi render. */
export type CrudColumn<TData extends BaseRecord> = ColumnType<TData> & {
  titleKey: string;
  options?: boolean;
  status?: boolean | StatusToneMap;
  statusLabel?: StatusLabeller;
  numeric?: boolean;
};

export interface CrudColumnsOptions<TData extends BaseRecord> {
  /** Độ rộng cột actions (mặc định 130px) */
  actionsWidth?: number | string;
  /** Cố định cột actions bên phải */
  fixedActions?: boolean | "right" | "left";
  /** Các hành động bổ sung ngoài Xem / Sửa / Xóa chuẩn */
  extraActions?: (record: TData) => ExtraActionItem[];
  /** Nội dung riêng của cột thao tác, thay cho bộ nút Xem / Sửa / Xóa. `null` là không có cột thao tác. */
  renderActions?: ((record: TData) => React.ReactNode) | null;
}

export const createCrudColumns = <TData extends BaseRecord>(
  resource: string,
  fields: ResourceColumn<TData>[],
  options?: CrudColumnsOptions<TData>,
): CrudColumn<TData>[] => {
  return [
    ...fields.map(
      ({
        dataIndex,
        titleKey,
        options: isEnum,
        sorter,
        status,
        statusLabel,
        width,
        minWidth,
        align,
        ellipsis,
        numeric,
        render,
      }) => ({
        dataIndex,
        key: dataIndex,
        sorter,
        titleKey,
        width,
        minWidth,
        align: align ?? (numeric ? "right" : "left"),
        className: numeric ? "tabular-nums" : undefined,
        ellipsis: ellipsis === true ? { showTitle: false } : ellipsis,
        numeric,
        ...(isEnum ? { options: isEnum } : {}),
        ...(status ? { status, statusLabel } : {}),
        ...(render ? { render } : {}),
      }),
    ),
    ...(options?.renderActions === null ? [] : [{
      key: "actions",
      titleKey: "columns.actions",
      width: options?.actionsWidth ?? 130,
      align: options?.renderActions ? "left" as const : "center" as const,
      fixed: options?.fixedActions === true ? "right" : (options?.fixedActions ?? undefined),
      render: (_: unknown, record: TData) =>
        options?.renderActions ? (
          options.renderActions(record)
        ) : (
          <ActionButtons
            record={record as BaseRecord}
            resource={resource}
            extraActions={options?.extraActions ? options.extraActions(record) : undefined}
          />
        ),
    }]),
  ];
};
