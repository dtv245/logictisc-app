/** Đổi giá trị hồ sơ tài xế giữa bản ghi, form và request. */
import dayjs, { type Dayjs } from "dayjs";
import type { TFunction } from "i18next";

import { formatDateOnly, formatDateTime } from "@/utils/formatters/dateTime";
import type { DriverProfileField, DriverProfileSectionDefinition, ProfileRow } from "@/components/drivers/profile/driverProfileSections";
import { ApiHttpError } from "@/lib/httpError";
import { statusTone } from "@/utils/statusTone";
import { StatusTag } from "@/components/ui/StatusTag";

export type ModalMode = "create" | "edit";

export const isDayjsValue = (value: unknown): value is Dayjs => dayjs.isDayjs(value);

export const stringValue = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
};

export const dateTimeInHoChiMinh = (value: string): Dayjs | undefined => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "00";
  const parsed = dayjs(`${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:${part("second")}`);
  return parsed.isValid() ? parsed : undefined;
};

export const fieldName = (field: DriverProfileField, t: TFunction): string =>
  t(`driverProfile.fields.${field.key}`, { defaultValue: field.key });

export const formatFieldValue = (
  fieldKey: string,
  value: unknown,
  definition: DriverProfileSectionDefinition,
  locale: string,
  t: TFunction,
) => {
  if (value === null || value === undefined || value === "") return "—";
  if (fieldKey === "expiryStatus" || fieldKey === "medicalCertificateExpiryStatus") {
    const status = stringValue(value);
    return (
      <StatusTag
        label={t(`driverProfile.expiryStatuses.${status}`, { defaultValue: status })}
        tone={statusTone(status, "expiry")}
      />
    );
  }
  const field = definition.fields.find((item) => item.key === fieldKey);
  if (field?.kind === "date") return formatDateOnly(stringValue(value), { locale, timeZone: "Asia/Ho_Chi_Minh" });
  if (field?.kind === "datetime") return formatDateTime(stringValue(value), { locale, timeZone: "Asia/Ho_Chi_Minh" });
  if (typeof value === "boolean") return t(value ? "driverProfile.values.yes" : "driverProfile.values.no");
  if (["availability", "conclusion", "contractType", "type", "status", "resolutionStatus", "gender", "maritalStatus"].includes(fieldKey)) {
    const text = stringValue(value);
    return t(`driverProfile.values.${text}`, { defaultValue: text });
  }
  if (Array.isArray(value)) return value.map(stringValue).join(", ") || "—";
  return stringValue(value) || "—";
};

export const visibleFields = (definition: DriverProfileSectionDefinition, mode: ModalMode): DriverProfileField[] =>
  definition.fields.filter((field) => !(mode === "create" && field.editOnly) && !(mode === "edit" && field.createOnly));

export const normalizeInitialValues = (
  row: ProfileRow | undefined,
  fields: readonly DriverProfileField[],
): Record<string, unknown> => Object.fromEntries(fields.flatMap((field) => {
  const value = row?.[field.key];
  if (value === undefined || value === null) return [];
  if ((field.kind === "date" || field.kind === "datetime") && typeof value === "string") {
    const parsed = field.kind === "datetime" ? dateTimeInHoChiMinh(value) : dayjs(value);
    return parsed?.isValid() ? [[field.key, parsed]] : [];
  }
  return [[field.key, value]];
}));

export const buildRequestBody = (
  values: Record<string, unknown>,
  fields: readonly DriverProfileField[],
): Record<string, unknown> => fields.reduce<Record<string, unknown>>((body, field) => {
  const value = values[field.key];
  if (value === undefined || value === "" || value === null) {
    body[field.key] = null;
    return body;
  }
  if ((field.kind === "date" || field.kind === "datetime") && isDayjsValue(value)) {
    body[field.key] = field.kind === "date" ? value.format("YYYY-MM-DD") : value.format("YYYY-MM-DDTHH:mm:ss[+07:00]");
    return body;
  }
  body[field.key] = value;
  return body;
}, {});

export const getErrorStatus = (error: unknown): number | undefined => error instanceof ApiHttpError ? error.statusCode : undefined;
export const getErrorMessage = (error: unknown): string => error instanceof Error ? error.message : "";
