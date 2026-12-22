/**
 * Chứa các kiểu dữ liệu nhân sự, phân quyền, giấy phép và chấm công.
 */

import type {
  AuditableEntity,
  DatabaseInterval,
} from "@/types/common.types";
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

/** Bản ghi chấm công kèm nhân viên và hóa đơn lương. */
export interface TimeEntryWithRelations extends TimeEntry {
  employee?: Employee;
  payrollInvoice?: Invoice | null;
}
