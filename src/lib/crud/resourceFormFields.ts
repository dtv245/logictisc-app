/** Hàm dựng nhanh từng loại trường cho form CRUD. */
import type {
  RelationRecord,
  ResourceFormField,
} from "@/types/crud/resourceForm.types";

export const text = (name: string, required = false): ResourceFormField => ({
  control: "text",
  name,
  required,
});

export const uuid = (name: string, required = false): ResourceFormField => ({
  control: "uuid",
  name,
  required,
});

export const relation = (
  name: string,
  relationResource: string,
  required = false,
  relationLabelFormat?: (record: RelationRecord) => string | undefined,
  relationLabelField?: string,
): ResourceFormField => ({
  control: "relation",
  name,
  required,
  relationResource,
  relationLabelFormat,
  relationLabelField,
});

export const number = (
  name: string,
  required = false,
  min?: number,
  max?: number | (() => number),
): ResourceFormField => ({
  control: "number",
  name,
  required,
  ...(min === undefined ? {} : { min }),
  ...(max === undefined ? {} : { max }),
});

/** Năm sau — `year` của xe không được vượt mốc này. */
export const nextYear = () => new Date().getFullYear() + 1;

/**
 * Trường server sở hữu: hiển thị nhưng không cho sửa. Xem `ResourceFormField.readOnly`.
 * `required` bị xoá vì trường không nhập được thì không thể bắt buộc nhập.
 */
export const boolean = (name: string): ResourceFormField => ({
  control: "boolean",
  name,
  required: true,
});

export const textarea = (name: string): ResourceFormField => ({
  control: "textarea",
  name,
});

export const datetime = (name: string, required = false): ResourceFormField => ({
  control: "datetime",
  name,
  required,
});

export const optionalAddress = [
  text("addressLine1"),
  text("addressLine2"),
  text("addressCity"),
  text("addressState"),
  text("addressZipCode"),
  text("addressCountry"),
] as const;

export const requiredAddress = [
  text("addressLine1", true),
  text("addressLine2"),
  text("addressCity", true),
  text("addressState", true),
  text("addressZipCode", true),
  text("addressCountry", true),
] as const;
