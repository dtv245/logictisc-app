/** Đổi bản ghi hồ sơ tài xế giữa backend và form. Giờ trên form luôn là giờ Việt Nam. */
import dayjs, { type Dayjs } from "dayjs";

import type { DriverRecordField } from "@/constants/driverRecords";
import { ATTENDANCE_TIME_ZONE, toZonedDayjs } from "@/utils/drivers/attendance";

export type DriverRecordRow = Record<string, unknown> & { id?: string };

const isDate = ({ kind }: DriverRecordField) => kind === "date" || kind === "datetime" || kind === "day";

export const nowInVietnam = (): Dayjs => toZonedDayjs(new Date().toISOString(), ATTENDANCE_TIME_ZONE) ?? dayjs();

/** Các ô hiện trên form: ô chỉ dành cho lúc sửa và ô ẩn thì bỏ ra. */
export const visibleFields = (fields: readonly DriverRecordField[], isEdit: boolean): DriverRecordField[] =>
  fields.filter(({ editOnly, kind }) => kind !== "hidden" && (isEdit || !editOnly));

export const toFormValues = (
  fields: readonly DriverRecordField[],
  record: DriverRecordRow | undefined,
): Record<string, unknown> =>
  Object.fromEntries(
    fields.flatMap((field) => {
      if (!record) return field.initial === undefined ? [] : [[field.key, field.initial]];
      const value = record[field.key];
      if (value === undefined || value === null) return [];
      if (!isDate(field)) return [[field.key, value]];
      const text = String(value);
      const date = field.kind === "date" ? dayjs(text) : toZonedDayjs(text, ATTENDANCE_TIME_ZONE);
      return date?.isValid() ? [[field.key, date]] : [];
    }),
  );

const toApiValue = (field: DriverRecordField, value: unknown): unknown => {
  if (value === undefined || value === null) return null;
  if (typeof value === "string") return value.trim() || null;
  if (isDate(field) && dayjs.isDayjs(value)) {
    if (field.kind === "date") return value.format("YYYY-MM-DD");
    return (field.kind === "day" ? value.startOf("day") : value).format("YYYY-MM-DDTHH:mm:ss[+07:00]");
  }
  return value;
};

/**
 * Backend thay cả bản ghi khi sửa, nên phải gửi đủ mọi trường. Ô không hiện trên form
 * (`shown` không chứa) thì gửi lại giá trị đang lưu, không thì dữ liệu đó bị xóa.
 */
export const toRequestBody = (
  fields: readonly DriverRecordField[],
  values: Record<string, unknown>,
  record: DriverRecordRow | undefined,
): Record<string, unknown> =>
  Object.fromEntries(
    fields
      .filter(({ editOnly }) => record || !editOnly)
      .map((field) => {
        if (field.dependsOn && values[field.dependsOn] !== true) return [field.key, null];
        const stored = record?.[field.key] ?? null;
        const value = field.key in values ? toApiValue(field, values[field.key]) : stored;
        return [field.key, field.blankKeepsStored && value === stored ? null : value];
      }),
  );

/** "****4821" và "790215004821" đều hiện là "•••• 4821". */
export const maskedNumber = (value: unknown): string => {
  const text = typeof value === "string" ? value.trim() : "";
  return text ? `•••• ${text.slice(-4)}` : "—";
};

/** Mục đang dùng trước, trong đó mục chính đứng đầu; mục đã ngưng dùng xuống cuối. */
export const activeFirst = <TItem extends { active: boolean; primary?: boolean }>(items: readonly TItem[] = []): TItem[] =>
  [...items].sort(
    (left, right) => Number(right.active) - Number(left.active) || Number(right.primary ?? false) - Number(left.primary ?? false),
  );
