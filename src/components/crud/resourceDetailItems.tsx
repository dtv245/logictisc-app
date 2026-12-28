/** Chuyển một bản ghi thành các dòng nhãn/giá trị cho ResourceDetailView. */
import { Space, Tag, Typography } from "antd";
import type { i18n as I18n, TFunction } from "i18next";
import type { ReactNode } from "react";

import { DEFAULT_CURRENCY } from "@/constants/currency";
import { StatusTag } from "@/components/ui/StatusTag";
import type { ResourceFormDefinition } from "@/types/crud/resourceForm.types";
import { translateOptional } from "@/locales";
import { formatDistance } from "@/utils/formatters/distance";
import { cubicFeetToCubicMeters, lbsToKg } from "@/utils/loads/loadUnits";
import { formatDateOnly, formatInstant } from "@/utils/formatters/dateTime";
import { formatMoney } from "@/utils/formatters/money";
import { statusOptionKey } from "@/utils/status/statusMatch";
import { statusTone } from "@/utils/status/statusTone";

const { Text } = Typography;

type DetailRecord = Record<string, unknown>;

export interface DetailItem {
  key: string;
  label: string;
  value: ReactNode;
}

interface DetailContext {
  getLabel: (key: string) => string;
  i18n: I18n;
  locale: string;
  record: DetailRecord;
  resource: string;
  /** Nhãn của trường `status`, để trùng với nhãn trên bảng. */
  statusLabelOf?: (status: string) => string;
  t: TFunction;
}

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

/** Trường nội bộ, hoặc tên đã hiện thay cho ID quan hệ. */
const HIDDEN_KEYS = [
  "__typename",
  "expectedVersion",
  "version",
  "billingChainId",
  "economicSign",
  "parentInvoiceId",
  "pickupBusinessDateChangeId",
  "ratingSnapshotId",
  "customerName",
  "assignedTruckNumber",
  "assignedDispatcherName",
  "mainDriverName",
  "secondaryDriverName",
  "invoiceNumber",
  "truckNumber",
  "roleName",
];

/** ID quan hệ → trường tên/số để hiện thay cho ID. */
const RELATION_NAME_KEYS: Readonly<Record<string, string>> = {
  customerId: "customerName",
  assignedTruckId: "assignedTruckNumber",
  truckId: "truckNumber",
  assignedDispatcherId: "assignedDispatcherName",
  mainDriverId: "mainDriverName",
  secondaryDriverId: "secondaryDriverName",
  invoiceId: "invoiceNumber",
  roleId: "roleName",
};

const toKm = (locale: string, miles: number) =>
  formatDistance(miles, "mi", { displayUnit: "km", locale, maximumFractionDigits: 1 });

/** Backend lưu dặm, lbs, ft³; màn hình hiện km, kg, m³. */
const MEASURE_FORMATTERS: Readonly<Record<string, (locale: string, stored: number) => string>> = {
  distance: toKm,
  totalDistance: toKm,
  plannedDistanceMiles: toKm,
  actualDistanceMiles: toKm,
  loadedMiles: toKm,
  emptyMiles: toKm,
  weightLbs: (locale, lbs) => `${lbsToKg(lbs).toLocaleString(locale)} kg`,
  volumeCuft: (locale, cuft) => `${cubicFeetToCubicMeters(cuft).toLocaleString(locale)} m³`,
};

const ADDRESS_PARTS = ["Line1", "Line2", "City", "State", "ZipCode", "Country"];

export const emptyDetailValue = <Text type="secondary">—</Text>;

const joinAddress = (parts: readonly unknown[]): string =>
  parts.filter(Boolean).map(String).join(", ");

/** Tìm nhãn theo thứ tự: trường form, cột của resource, cột chung, crud, rồi tách tên trường. */
export const createLabelResolver =
  (i18n: I18n, t: TFunction, resource: string) =>
  (key: string): string => {
    const translationKey = [
      `forms.fields.${key}`,
      `columns.${resource}.${key}`,
      `columns.${key}`,
      `crud.${key}`,
    ].find((candidate) => i18n.exists(candidate));
    if (translationKey) return t(translationKey);

    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

/** Gộp các trường địa chỉ thành một dòng và đánh dấu chúng đã hiển thị. */
const collectAddressItems = (
  { i18n, record, t }: DetailContext,
  processedKeys: Set<string>,
): DetailItem[] => {
  const items: DetailItem[] = [];
  const addItem = (key: string, labelKey: string, fallback: string, text: string) =>
    items.push({
      key,
      label: translateOptional(i18n, (k) => t(k), labelKey, fallback),
      value: text,
    });

  const addFlatAddress = (
    prefix: string,
    key: string,
    fallback: string,
    extraKeys: readonly string[] = [],
  ) => {
    const fieldKeys = ADDRESS_PARTS.map((part) => `${prefix}${part}`);
    const [line1Key, , cityKey] = fieldKeys;
    if (!record[line1Key] && !record[cityKey]) return;
    addItem(
      key,
      `forms.fields.${key}`,
      fallback,
      joinAddress(fieldKeys.map((fieldKey) => record[fieldKey])),
    );
    [...fieldKeys, ...extraKeys].forEach((k) => processedKeys.add(k));
  };
  const addNamedAddress = (name: string, fallback: string) =>
    addFlatAddress(`${name}Address`, `${name}Address`, fallback, [
      `${name}LocationLatitude`,
      `${name}LocationLongitude`,
    ]);

  addNamedAddress("origin", "Địa chỉ xuất phát");
  addNamedAddress("destination", "Địa chỉ giao hàng");
  addNamedAddress("billing", "Địa chỉ thanh toán");
  addFlatAddress("address", "address", "Địa chỉ");

  const { address } = record;
  if (address && typeof address === "object" && !Array.isArray(address)) {
    const { line1, line2, city, state, zipCode, country } =
      address as DetailRecord;
    const text = joinAddress([line1, line2, city, state, zipCode, country]);
    if (text) addItem("addressObject", "forms.fields.address", "Địa chỉ", text);
    processedKeys.add("address");
  }
  return items;
};

const relationValue = (key: string, record: DetailRecord): ReactNode => {
  const nameKey = Object.hasOwn(RELATION_NAME_KEYS, key)
    ? RELATION_NAME_KEYS[key]
    : undefined;
  const name = nameKey ? record[nameKey] : undefined;
  if (!name) return undefined;
  if (key === "invoiceId") return <Text strong>#{String(name)}</Text>;
  if (key !== "customerId") return <Text strong>{String(name)}</Text>;
  return (
    <Space direction="vertical" size={0}>
      <Text strong>{String(name)}</Text>
      {record[key] ? (
        <Text type="secondary" style={{ fontSize: 12 }}>
          {String(record[key])}
        </Text>
      ) : null}
    </Space>
  );
};

const dateValue = (value: string, locale: string): string => {
  if (ISO_DATE_ONLY_REGEX.test(value)) return formatDateOnly(value, { locale });
  try {
    return formatInstant(value, {
      format: {
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23",
        minute: "2-digit",
        month: "2-digit",
        year: "numeric",
      },
      locale,
    });
  } catch {
    return value;
  }
};

const isDateField = (key: string, value: string): boolean =>
  ISO_DATE_ONLY_REGEX.test(value) ||
  ISO_DATETIME_REGEX.test(value) ||
  key.endsWith("Date") ||
  key.endsWith("At");

/** Định dạng một trường theo tên và kiểu dữ liệu. */
const describeField = (
  key: string,
  { i18n, locale, record, resource, statusLabelOf, t }: DetailContext,
): Pick<DetailItem, "value"> => {
  const relation = relationValue(key, record);
  if (relation) return { value: relation };

  const rawValue = record[key];
  if (rawValue === null || rawValue === undefined || rawValue === "") {
    return { value: emptyDetailValue };
  }
  if (key === "status" || key.endsWith("Status")) {
    const status = String(rawValue);
    const label = key === "status" && statusLabelOf
      ? statusLabelOf(status)
      : translateOptional(i18n, (k) => t(k), statusOptionKey(status), status);
    return { value: <StatusTag label={label} tone={statusTone(status, key === "expiryStatus" ? "expiry" : resource)} /> };
  }
  if (typeof rawValue === "boolean") {
    return {
      value: (
        <Tag color={rawValue ? "green" : "default"}>
          {rawValue
            ? t("common.yes", { defaultValue: "Có" })
            : t("common.no", { defaultValue: "Không" })}
        </Tag>
      ),
    };
  }
  if (key.endsWith("Amount") && typeof rawValue === "number") {
    const currency = String(
      record[key.replace(/Amount$/, "Currency")] || record.currency || DEFAULT_CURRENCY,
    );
    return {
      value: <Text strong>{formatMoney(rawValue, { currency, locale })}</Text>,
    };
  }
  if (typeof rawValue === "number" && Object.hasOwn(MEASURE_FORMATTERS, key)) {
    return { value: MEASURE_FORMATTERS[key](locale, rawValue) };
  }
  if (typeof rawValue === "string" && isDateField(key, rawValue)) {
    return { value: dateValue(rawValue, locale) };
  }
  if (typeof rawValue === "object") {
    return { value: JSON.stringify(rawValue) };
  }
  return { value: String(rawValue) };
};

/** Mã số và ID trước, rồi địa chỉ gộp, rồi các trường theo thứ tự của form và của bản ghi. */
export const buildDetailItems = (
  context: DetailContext,
  definition?: ResourceFormDefinition,
): DetailItem[] => {
  const { getLabel, record } = context;
  const items: DetailItem[] = [];
  const processedKeys = new Set<string>();

  if (record.number !== undefined && record.number !== null) {
    items.push({
      key: "number",
      label: getLabel("number"),
      value: <Text strong>#{String(record.number)}</Text>,
    });
    processedKeys.add("number");
  }
  if (record.id !== undefined && record.id !== null) {
    const id = String(record.id);
    items.push({
      key: "id",
      label: getLabel("id"),
      value: <Text copyable={{ text: id }}>{id}</Text>,
    });
    processedKeys.add("id");
  }
  items.push(...collectAddressItems(context, processedKeys));

  const formKeys = (definition?.fields ?? []).map((field) => field.name);
  const recordKeys = Object.keys(record).filter(
    (key) => formKeys.includes(key) || !HIDDEN_KEYS.includes(key),
  );

  for (const key of [...formKeys, ...recordKeys]) {
    if (processedKeys.has(key)) continue;
    // Đơn vị tiền đã hiện cùng số tiền thì không lặp lại.
    if (
      key.endsWith("Currency") &&
      record[key.replace(/Currency$/, "Amount")] !== undefined
    ) {
      continue;
    }
    items.push({ key, label: getLabel(key), ...describeField(key, context) });
    processedKeys.add(key);
  }
  return items;
};
