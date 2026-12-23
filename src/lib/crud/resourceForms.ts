/**
 * Declares backend-confirmed JSON request fields for generic Refine forms.
 * Documents are excluded because their create contract is multipart, while
 * notifications do not expose generic create/update endpoints.
 */

import { translate } from "@/locales/translate";
import type {
  EditableResourceName,
  ResourceFormControl,
  ResourceFormDefinition,
  ResourceFormField,
} from "@/types/crud/resourceForm.types";
import {
  boolean,
  datetime,
  number,
  optionalAddress,
  relation,
  requiredAddress,
  text,
  textarea,
  uuid,
} from "@/lib/crud/resourceFormFields";
import { truckSections } from "@/lib/crud/truckFormSections";

export function findSectionKeyForField(
  definition: ResourceFormDefinition,
  fieldName: string | readonly (string | number)[],
): string | undefined {
  if (!definition.sections) {
    return undefined;
  }
  const targetName = Array.isArray(fieldName)
    ? String(fieldName[fieldName.length - 1])
    : String(fieldName);
  for (const section of definition.sections) {
    if (section.fields.some((field) => field.name === targetName)) {
      return section.key;
    }
  }
  return undefined;
}

/**
 * Control nào chiếm cả chiều ngang, kể cả khi form xếp nhiều cột.
 *
 * Suy ra từ `control` chứ không bắt từng định nghĩa tự khai: đây là thuộc tính của
 * *loại control*, nên để nơi khai field tự nhớ là kiểu gì cũng có field bị bỏ sót, và
 * triệu chứng chỉ hiện ra khi nhìn — một `textarea` cao 3 dòng bị kẹp trong nửa cột.
 *
 * Khai bằng `Record` đủ khoá nên thêm control mới vào `ResourceFormControl` là **lỗi
 * biên dịch** ngay tại đây, buộc phải quyết định nó rộng hay hẹp.
 */
const FULL_WIDTH_BY_CONTROL: Record<ResourceFormControl, boolean> = {
  boolean: false,
  datetime: false,
  date: false,
  email: false,
  number: false,
  relation: false,
  select: false,
  text: false,
  textarea: true,
  tripStops: true,
  uuid: false,
};

export const isFullWidthControl = (field: ResourceFormField): boolean =>
  field.span === 2 || FULL_WIDTH_BY_CONTROL[field.control];

export const resourceFormDefinitions: Readonly<
  Record<EditableResourceName, ResourceFormDefinition>
> = {
  customers: {
    fields: [
      text("name", true),
      { control: "email", name: "email" },
      text("phone"),
      text("status", true),
      textarea("notes"),
      text("taxId"),
      boolean("isVatExempt"),
      ...optionalAddress,
    ],
  },
  employees: {
    fields: [
      { control: "email", name: "email", required: true },
      text("firstName", true),
      text("lastName", true),
      text("phoneNumber"),
      text("salaryType", true),
      text("status", true),
      datetime("joinedDate", true),
      relation("roleId", "roles", false, (r) => r.displayName || r.name || r.id),
      number("salaryAmount", true, 0),
      text("salaryCurrency", true),
      ...optionalAddress,
    ],
  },
  drivers: {
    fields: [
      { control: "email", name: "email", required: true },
      text("firstName", true),
      text("lastName", true),
      text("phoneNumber"),
      text("salaryType", true),
      text("status", true),
      datetime("joinedDate", true),
      number("salaryAmount", true, 0),
      text("salaryCurrency", true),
      ...optionalAddress,
    ],
  },
  terminals: {
    fields: [
      text("name", true),
      { ...text("code", true), pattern: /^[A-Za-z]{5}$/u, uppercase: true },
      { ...text("countryCode", true), pattern: /^[A-Za-z]{2}$/u, uppercase: true },
      {
        ...text("type", true),
        component: "select",
        options: [
          "SEA_PORT",
          "RAIL_TERMINAL",
          "INLAND_DEPOT",
          "AIR_CARGO",
          "BORDER_CROSSING",
        ],
      },
      textarea("notes"),
      ...requiredAddress,
    ],
  },
  trucks: {
    sections: truckSections,
    fields: truckSections.flatMap((section) => section.fields),
  },
  loads: {
    fields: [
      text("name", true),
      {
        ...text("type", true),
        component: "select",
        options: ["STANDARD", "EXPEDITED", "REEFER", "FLATBED"],
        selectMode: "tags",
      },
      // Phải khớp đúng `LoadStatus` (5 giá trị). Thiếu giá trị nào thì load đang ở
      // trạng thái đó mở form edit sẽ ra ô trống và bị ghi đè khi lưu.
      //
      // Lưu ý: KHÔNG suy enum của form từ `src/types/*.dto.ts` — chính DTO từng khai thừa
      // `pending`/`in_transit`, và bản sửa theo DTO đó đã ghi đè mất trạng thái thật.
      // Nguồn sự thật là enum Java của backend; xem `resourceFormEnums.test.ts`.
      {
        ...text("status", true),
        component: "select",
        options: ["draft", "dispatched", "picked_up", "delivered", "cancelled"],
        selectMode: "tags",
      },
      number("distance", true, 0),
      // Server công bố, không phải người dùng khai.
      boolean("isInProximity"),
      relation("customerId", "customers", true, (r) => r.name || r.id),
      relation(
        "assignedTruckId",
        "trucks",
        false,
        (r) => r.number ? `${r.number} (${r.licensePlate || "Xe"})` : r.id,
      ),
      relation(
        "assignedDispatcherId",
        "employees",
        false,
        (r) => r.firstName ? `${r.firstName} ${r.lastName}` : (r.email || r.id),
      ),
      {
        ...text("source", true),
        component: "select",
        options: ["MANUAL", "EDI", "DAT", "TRUCKSTOP", "CUSTOMER_PORTAL", "LOAD_BOARD", "API"],
        selectMode: "tags",
      },
      datetime("requestedPickupDate"), datetime("requestedDeliveryDate"), textarea("notes"),
      boolean("isHazmat"), text("hazmatClass"), text("unNumber"),
      // Containers/terminals have UI files but are absent from the active API
      // provider allowlist. Keep raw optional IDs until their list endpoints are enabled.
      uuid("containerId"),
      uuid("originTerminalId"),
      uuid("destinationTerminalId"),
      text("externalSourceProvider"),
      text("externalSourceId"), text("externalBrokerReference"),
      number("deliveryCostAmount", true, 0), text("deliveryCostCurrency", true),
      text("originAddressLine1", true), text("originAddressLine2"),
      text("originAddressCity", true), text("originAddressState", true),
      text("originAddressZipCode", true), text("originAddressCountry", true),
      number("originLocationLatitude", true, -90, 90), number("originLocationLongitude", true, -180, 180),
      text("destinationAddressLine1", true), text("destinationAddressLine2"),
      text("destinationAddressCity", true), text("destinationAddressState", true),
      text("destinationAddressZipCode", true), text("destinationAddressCountry", true),
      number("destinationLocationLatitude", true, -90, 90), number("destinationLocationLongitude", true, -180, 180),
    ],
  },
  trips: {
    fields: [
      text("name", true), number("totalDistance", true, 0),
      // Phải khớp đúng `TripStatus` (4 giá trị) — `trip/TripStatus.java`.
      text("status", true),
      relation(
        "truckId",
        "trucks",
        false,
        (r) => r.number ? `${r.number} (${r.licensePlate || "Xe"})` : r.id,
      ),
    ],
  },
  invoices: {
    fields: [
      text("type", true),
      text("status", true),
      text("taxBehavior", false), textarea("notes"),
      datetime("dueDate"),
      relation("loadId", "loads", false, (r) => r.name ? `Load #${r.number ?? ""} ${r.name}` : r.id),
      relation("customerId", "customers", false, (r) => r.name || r.id),
      number("subtotalAmount", true, 0), text("subtotalCurrency", true),
      number("taxTotalAmount", true, 0), text("taxTotalCurrency", true),
      number("totalAmount", true, 0), text("totalCurrency", true),
    ],
  },
  payments: {
    // Dedicated create supplies PENDING/key; metadata editor uses a separate definition.
    fields: [
      relation("invoiceId", "invoices", true, (r) => r.number ? translate("crud.invoiceOption", { number: r.number }) : r.id),
      { ...number("amountAmount", true, 0), stringMode: true }, text("amountCurrency", true),
      textarea("description"), text("referenceNumber"),
      ...requiredAddress.map((field) => ({ ...field, name: `billing${field.name.charAt(0).toUpperCase()}${field.name.slice(1)}` })),
    ],
  },
};

export const createResourceFormInitialValues = (
  definition: ResourceFormDefinition,
): Record<string, unknown> => {
  const entries: Array<readonly [string, unknown]> = [];
  for (const field of definition.fields) {
    // Không seed trường server sở hữu: gửi `false` lúc create là client tự khẳng
    // định một sự thật của server (ví dụ `isInProximity`).
    if (field.readOnly) {
      continue;
    }
    if (field.defaultValue !== undefined) {
      entries.push([field.name, field.defaultValue]);
      continue;
    }
    if (field.control === "boolean") {
      entries.push([field.name, false]);
    }
    if (field.control === "tripStops") {
      entries.push([field.name, [{}]]);
    }
  }
  return Object.fromEntries(entries);
};

export const isEditableResourceName = (
  value: string | undefined,
): value is EditableResourceName =>
  value !== undefined && value in resourceFormDefinitions;

/** Opens the section holding `errorFieldName`, then scrolls to and focuses it. */
export function focusFirstFormErrorWithSections(
  form: { scrollToField: (name: string | number | readonly (string | number)[], options?: ScrollIntoViewOptions & { focus?: boolean }) => void },
  definition: ResourceFormDefinition,
  errorFieldName: string | readonly (string | number)[],
  openSection?: (sectionKey: string) => void,
): boolean {
  const sectionKey = findSectionKeyForField(definition, errorFieldName);
  if (sectionKey && openSection) {
    openSection(sectionKey);
  }
  form.scrollToField(errorFieldName, {
    block: "center",
    focus: true,
  });
  return true;
}
