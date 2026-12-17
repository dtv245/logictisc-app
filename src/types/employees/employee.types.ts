/**
 * Chứa các kiểu dữ liệu nhân sự, phân quyền, giấy phép và chấm công.
 */

import type {
  AuditableEntity,
  DatabaseInterval,
} from "@/types/common.types";
import type { Document } from "@/types/documents/document.types";
import type { Invoice } from "@/types/invoices/invoice.types";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type SalaryType = string;

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type EmployeeStatus = string;

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type DriverLicenseClass = "A" | "B" | "C";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type DriverLicenseStatus = "active" | "expired" | "suspended" | "revoked";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type TimeEntryType = "regular" | "overtime" | "break" | "leave";

/** Nhân viên thuộc tenant, bao gồm tài xế và điều phối viên. */
/** Flat EmployeeView projection from the verified handoff; UI presentation does not add wire fields. */
export interface Employee {
  addressCity?: string | null;
  addressCountry?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  addressState?: string | null;
  addressZipCode?: string | null;
  email: string;
  firstName: string;
  id: string;
  joinedDate: string;
  lastName: string;
  phoneNumber?: string | null;
  roleId?: string | null;
  roleName?: string | null;
  salaryAmount?: number | null;
  salaryCurrency?: string | null;
  salaryType: string;
  status: string;
}

/** Giấy phép lái xe và thời hạn chứng nhận của nhân viên. */
export interface DriverLicense extends AuditableEntity {
  id: string;
  employeeId: string;
  licenseNumber: string;
  licenseClass: DriverLicenseClass;
  /** Danh sách endorsement theo định dạng chuỗi do backend cung cấp. */
  endorsements: string;
  issuingCountry: string;
  issuingRegion?: string | null;
  issuedDate: string;
  expiresAt: string;
  medicalCertExpiresAt?: string | null;
  status: DriverLicenseStatus;
  documentId?: string | null;
  lastReminderSentAt?: string | null;
  lastReminderThresholdDays?: number | null;
}

/** Vai trò phân quyền trong phạm vi tenant. */
export interface TenantRole {
  id: string;
  name: string;
  displayName?: string | null;
  normalizedName: string;
}

/** Claim quyền được gán cho một vai trò tenant. */
export interface TenantRoleClaim {
  id: string;
  claimType: string;
  claimValue: string;
  roleId: string;
}

/** Khoảng thời gian làm việc dùng cho tính lương. */
export interface TimeEntry extends AuditableEntity {
  id: string;
  employeeId: string;
  date: string;
  startTime: DatabaseInterval;
  endTime: DatabaseInterval;
  totalHours: number;
  type: TimeEntryType;
  payrollInvoiceId?: string | null;
  notes?: string | null;
}

/** Nhân viên kèm vai trò và giấy phép thường được tải cùng. */
export interface EmployeeWithRelations extends Employee {
  role?: TenantRole | null;
  driverLicenses?: DriverLicense[];
}

/** Giấy phép lái xe kèm tài liệu chứng minh. */
export interface DriverLicenseWithRelations extends DriverLicense {
  document?: Document | null;
}

/** Bản ghi chấm công kèm nhân viên và hóa đơn lương. */
export interface TimeEntryWithRelations extends TimeEntry {
  employee?: Employee;
  payrollInvoice?: Invoice | null;
}
