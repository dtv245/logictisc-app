/**
 * Khai báo filter cho `FilterBar`.
 *
 * Hai nguồn sự thật được **nối** ở đây, không chép lại giá trị nào:
 *
 * - **Field nào được lọc** — `allowedFilterFields` trong `resourceRegistry.ts`.
 *   `serializeFilters` ném `FILTER_FIELD_NOT_ALLOWED` khi gặp field ngoài allowlist
 *   (`utils/querySerializer.ts`), nên đây không phải chuyện gọn gàng mà là
 *   điều kiện để list tải được: một filter sai làm hỏng cả query, không chỉ filter đó.
 *   Test `resourceFilterControls.test.ts` khoá bất biến này.
 * - **Field đó là loại gì** — `resourceFormDefinitions`. `select` mượn `options`,
 *   `relation` mượn `relationResource`. Nhờ vậy enum của filter **không thể lệch** với
 *   enum của form, và test neo enum (`resourceFormEnums.test.ts`) bảo vệ luôn filter.
 *   Đây đúng là lớp lỗi đã xảy ra thật ở `loads.status`/`trips.status`.
 *
 * `formField` tồn tại vì query param của backend không luôn trùng tên field trong DTO:
 * `loads` lọc bằng `dispatcherId` nhưng form khai `assignedDispatcherId`.
 *
 * Field nào không biểu diễn được (control `text`/`number`/`datetime` trong form, hoặc
 * resource không có form) thì **không được khai** — thà thiếu một ô lọc còn hơn hiện
 * một ô gửi lên giá trị mà contract không nhận.
 */

import {
  isEditableResourceName,
  resourceFormDefinitions,
} from "@/lib/crud/resourceForms";
import type { ResourceFormField } from "@/types/crud/resourceForm.types";
import { CUSTOMER_STATUSES } from "@/utils/customers/customerDisplay";
import { DOCUMENT_STATUSES, DOCUMENT_TYPES } from "@/utils/documents/documentDisplay";
import { DRIVER_AVAILABILITIES, DRIVER_STATUSES } from "@/utils/drivers/driverDisplay";
import { INVOICE_STATUSES, INVOICE_TYPES } from "@/utils/invoices/invoiceStatus";
import { SETTLEMENT_STATUSES, SETTLEMENT_TYPES } from "@/utils/settlements/settlementStatus";
import { TERMINAL_TYPES } from "@/utils/terminals/terminalDisplay";
import { TRUCK_STATUSES, TRUCK_TYPES } from "@/utils/trucks/truckDisplay";

export type ResourceFilterKind = "search" | "text" | "select" | "relation";

export interface ResourceFilterControl {
  /** Query param gửi lên backend; luôn nằm trong `allowedFilterFields`. */
  field: string;
  kind: ResourceFilterKind;
  /** Khoá locale nhãn — mặc định dùng chung `forms.fields.*` với form. */
  labelKey: string;
  /** Khoá locale chữ gợi ý trong ô tìm; bỏ trống thì dùng câu chung. */
  placeholderKey?: string;
  /** Chỉ có ở `kind: "select"`; giá trị enum, dịch qua `optionLabels`. */
  options?: readonly string[];
  /** Tên của từng giá trị khi danh sách do màn đọc từ máy chủ (kỳ lương, tài xế). */
  optionNames?: Readonly<Record<string, string>>;
  /** Nhóm khoá locale của các giá trị; bỏ trống thì dùng `forms.options`. */
  optionLabels?: string;
  /** Bộ lọc này là hàng tab của bảng; bỏ trống thì `status` có danh sách giá trị là tab. */
  isTabs?: boolean;
  /** Chỉ có ở `kind: "relation"`; resource để `EntityPicker` nạp options. */
  relationResource?: string;
}

interface FilterDeclaration {
  /** Query param. */
  field: string;
  /** Field trong `resourceFormDefinitions` để mượn control; bỏ trống khi trùng tên. */
  formField?: string;
  /** Lọc theo bản ghi khác khi form không có ô tương ứng (xe của đơn do chuyến quyết định). */
  relationResource?: string;
  /** Giá trị backend nhận khi form không có danh sách chọn cho field này. */
  options?: readonly string[];
  /** Nhóm khoá locale của các giá trị khi `forms.options` không nói đúng nghĩa. */
  optionLabels?: string;
  /** Dùng làm hàng tab của bảng thay cho `status`. */
  isTabs?: boolean;
  /** Nhãn riêng khi nhãn của form không hợp với bộ lọc (form ghi "Mã khách hàng"). */
  labelKey?: string;
  /** Chữ gợi ý của ô tìm: nói đúng những gì backend tìm được ở đối tượng này. */
  placeholderKey?: string;
}

/** Đúng danh sách ở `GET /api/meta/enums`; bộ lọc của backend so khớp chính xác các giá trị này. */
const LOAD_STATUSES = [
  "DRAFT", "OPEN", "PENDING", "ASSIGNED", "DISPATCHED",
  "PICKED_UP", "IN_TRANSIT", "DELIVERED", "COMPLETED", "CANCELLED",
] as const;
const TRIP_STATUSES = ["PLANNED", "ACTIVE", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;

const filterDeclarations: Readonly<
  Record<string, readonly FilterDeclaration[]>
> = {
  customers: [
    { field: "search", placeholderKey: "customers.searchHint" },
    { field: "status", options: CUSTOMER_STATUSES },
  ],
  employees: [{ field: "search" }, { field: "status" }, { field: "roleId" }],
  drivers: [
    { field: "search", placeholderKey: "drivers.searchHint" },
    {
      field: "availability",
      isTabs: true,
      labelKey: "drivers.columns.availability",
      optionLabels: "drivers.availability",
      options: DRIVER_AVAILABILITIES,
    },
    { field: "status", labelKey: "drivers.filterStatus", optionLabels: "drivers.status", options: DRIVER_STATUSES },
  ],
  trucks: [
    { field: "search", placeholderKey: "trucks.searchHint" },
    { field: "status", options: TRUCK_STATUSES },
    { field: "type", labelKey: "trucks.filterBody", optionLabels: "trucks.types", options: TRUCK_TYPES },
  ],
  loads: [
    { field: "search", placeholderKey: "loadList.filters.searchHint" },
    { field: "status", options: LOAD_STATUSES },
    { field: "customerId", labelKey: "loadList.filters.customer" },
    { field: "truckId", relationResource: "trucks" },
    { field: "dispatcherId", formField: "assignedDispatcherId", labelKey: "loadList.filters.dispatcher" },
  ],
  trips: [
    { field: "search", placeholderKey: "tripList.searchHint" },
    { field: "status", options: TRIP_STATUSES },
    { field: "truckId" },
  ],
  invoices: [
    { field: "status", optionLabels: "invoices.status", options: INVOICE_STATUSES },
    { field: "customerId", labelKey: "invoices.filterCustomer" },
    { field: "type", labelKey: "invoices.filterType", optionLabels: "invoices.types", options: INVOICE_TYPES },
  ],
  // Phiếu đã đối chiếu có nhiều tên trạng thái mà backend chỉ lọc một tên mỗi lần, nên không làm tab riêng.
  payments: [
    { field: "status", isTabs: true, labelKey: "payments.columns.status", optionLabels: "payments.status", options: ["PENDING", "CANCELLED"] },
    { field: "invoiceId", labelKey: "payments.filterInvoice", relationResource: "invoices" },
  ],
  terminals: [
    { field: "search", placeholderKey: "terminals.searchHint" },
    { field: "type", labelKey: "terminals.info.type", optionLabels: "terminals.types", options: TERMINAL_TYPES },
  ],
  documents: [
    { field: "type", isTabs: true, labelKey: "documents.columns.type", optionLabels: "documents.types", options: DOCUMENT_TYPES },
    { field: "status", labelKey: "documents.columns.status", optionLabels: "documents.status", options: DOCUMENT_STATUSES },
    { field: "loadId", labelKey: "documents.filterLoad", relationResource: "loads" },
    { field: "truckId", labelKey: "documents.filterTruck", relationResource: "trucks" },
  ],
  settlements: [
    { field: "status", labelKey: "driverSettlements.columns.status", optionLabels: "driverSettlements.status", options: SETTLEMENT_STATUSES },
    // Kỳ và tài xế do màn đọc từ máy chủ rồi đưa vào qua `filterOptions`.
    { field: "payPeriodId", labelKey: "driverSettlements.columns.period", options: [] },
    { field: "driverId", labelKey: "driverSettlements.columns.driver", options: [] },
    { field: "settlementType", labelKey: "driverSettlements.columns.type", optionLabels: "driverSettlements.types", options: SETTLEMENT_TYPES },
  ],
};

const findField = (
  fields: readonly ResourceFormField[],
  name: string,
): ResourceFormField | undefined =>
  fields.find((field) => field.name === name);

const toControl = (
  field: string,
  descriptor: ResourceFormField,
): ResourceFilterControl | undefined => {
  const labelKey = `forms.fields.${descriptor.name}`;

  if (descriptor.control === "text") return { field, kind: "text", labelKey };

  if (descriptor.control === "select" && descriptor.options) {
    return { field, kind: "select", labelKey, options: descriptor.options };
  }

  if (descriptor.control === "relation" && descriptor.relationResource) {
    return {
      field,
      kind: "relation",
      labelKey,
      relationResource: descriptor.relationResource,
    };
  }

  return undefined;
};

/**
 * Trả về các control lọc của một resource, đã sẵn sàng để render.
 *
 * Resource không có trong bảng khai báo trả về mảng rỗng — `FilterBar` khi đó không
 * render gì, thay vì đoán ra một bộ lọc.
 */
export const resolveFilterControls = (
  resource: string,
): readonly ResourceFilterControl[] => {
  const declared = filterDeclarations[resource];
  if (!declared) {
    return [];
  }

  const fields = isEditableResourceName(resource)
    ? resourceFormDefinitions[resource].fields
    : [];

  const controls: ResourceFilterControl[] = [];

  for (const { field, formField, isTabs, labelKey: ownLabelKey, optionLabels, options, placeholderKey, relationResource } of declared) {
    if (field === "search") {
      controls.push({ field, kind: "search", labelKey: ownLabelKey ?? "filters.search", placeholderKey });
      continue;
    }

    const labelKey = ownLabelKey ?? `forms.fields.${field}`;
    if (options) {
      controls.push({ field, isTabs, kind: "select", labelKey, optionLabels, options });
      continue;
    }

    if (relationResource) {
      controls.push({ field, kind: "relation", labelKey, relationResource });
      continue;
    }

    const descriptor = findField(fields, formField ?? field);
    const control = descriptor && toControl(field, descriptor);
    if (control) {
      controls.push(ownLabelKey ? { ...control, labelKey: ownLabelKey } : control);
    }
  }

  return controls;
};

/** Tên field đã khai cho một resource — dùng cho test bất biến với allowlist. */
export const declaredFilterFields = (resource: string): readonly string[] =>
  (filterDeclarations[resource] ?? []).map(({ field }) => field);

/** Danh sách resource có khai báo filter — test dùng để phủ hết, không bỏ sót. */
export const declaredFilterResources = (): readonly string[] =>
  Object.keys(filterDeclarations);
