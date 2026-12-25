export type EditableResourceName =
  | "customers"
  | "drivers"
  | "employees"
  | "terminals"
  | "trucks"
  | "loads"
  | "trips"
  | "invoices"
  | "payments";

export type ResourceFormControl =
  | "boolean"
  | "datetime"
  | "date"
  | "email"
  | "number"
  | "relation"
  | "select"
  | "text"
  | "textarea"
  | "tripStops"
  | "uuid";

export interface RelationRecord {
  id?: string;
  name?: string;
  code?: string;
  number?: string | number;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  licensePlate?: string;
  [key: string]: unknown;
}

export type FormFieldComponent =
  | "input"
  | "select"
  | "number"
  | "switch"
  | "entityPicker"
  | "multiSelect";

export interface FieldDependsOn {
  /** Tên trường được theo dõi để quyết định hiển thị */
  field: string;
  /**
   * Giá trị kỳ vọng để hiển thị trường này.
   * Nếu không truyền `condition`, so sánh giá trị form với `value`.
   * Đối với boolean: nếu không truyền `value`, mặc định coi là `true`.
   */
  value?: unknown;
  /** Hàm điều kiện tùy biến nhận vào giá trị trường phụ thuộc và toàn bộ form */
  condition?: (value: unknown, allValues: Record<string, unknown>) => boolean;
  /** Tự động reset giá trị của trường này khi bị ẩn. Mặc định `true`. */
  resetOnHide?: boolean;
}

export interface ResourceFormField {
  control: ResourceFormControl;
  /**
   * `max` của `InputNumber`. Nhận hàm khi giá trị phụ thuộc thời điểm render
   * (ví dụ `year` không được vượt năm sau).
   */
  max?: number | (() => number);
  maxLength?: number;
  min?: number;
  stringMode?: boolean;
  name: string;
  options?: readonly string[];
  /** Cho phép nhập một giá trị mở ngoài các gợi ý Select đã khai báo. */
  selectMode?: "multiple" | "tags";
  pattern?: RegExp;
  required?: boolean;
  /** Presentation-only disable; request ownership is enforced by the mutation whitelist. */
  readOnly?: boolean;
  uppercase?: boolean;
  relationResource?: string;
  relationLabelFormat?: (record: RelationRecord) => string | undefined;
  relationLabelField?: string;

  /** Số cột chiếm trên lưới 2 cột: 1 (nửa hàng) hoặc 2 (toàn hàng) */
  span?: 1 | 2;
  /** Component tường minh: ghi đè cách render theo control */
  component?: FormFieldComponent;
  /** Điều kiện hiển thị phụ thuộc vào field khác */
  dependsOn?: FieldDependsOn;
  /** Đơn vị hoặc hậu tố hiển thị (ví dụ "kg", "$") */
  unit?: string;
  suffix?: string;
  /** Khóa i18n cho văn bản hướng dẫn phụ (helper/extra text) */
  helperTextKey?: string;
  /** Khóa i18n cho placeholder */
  placeholderKey?: string;
  placeholder?: string;
  /** Giá trị mặc định khi khởi tạo */
  defaultValue?: unknown;
}

export interface ResourceFormSection {
  /** Định danh duy nhất của section */
  key: string;
  /** Khóa i18n tiêu đề section */
  titleKey: string;
  /** Khóa i18n mô tả phụ của section */
  descriptionKey?: string;
  /** Cho phép đóng/mở section */
  collapsible?: boolean;
  /** Trạng thái thu gọn mặc định */
  defaultCollapsed?: boolean;
  /** Danh sách các field thuộc section này */
  fields: readonly ResourceFormField[];
}

export interface ResourceFormDefinition {
  fields: readonly ResourceFormField[];
  sections?: readonly ResourceFormSection[];
}
