/**
 * Chứa các kiểu dữ liệu báo cáo kiểm tra xe của tài xế và khiếm khuyết.
 */

import type { AuditableEntity, GeoLocation } from "@/types/common.types";
import type { Employee } from "@/types/employees/employee.types";
import type { Trip } from "@/types/trips/trip.types";
import type { Truck } from "@/types/trucks/truck.types";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type DvirReportType = "pre_trip" | "post_trip";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type DvirReportStatus =
  | "draft"
  | "submitted"
  | "reviewed"
  | "certified";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type DvirDefectCategory =
  | "brakes"
  | "engine"
  | "lights"
  | "steering"
  | "tires"
  | "other";

// Backend lưu trường này dạng String tự do (không có enum Java); các giá trị là danh sách UI đưa ra, backend không kiểm tra.
export type DvirDefectSeverity = "minor" | "major" | "out_of_service";

/** Kết quả đánh giá kiểm tra an toàn xe DVIR. */
export type DvirResult = "safe" | "defect_found" | "out_of_service";

/** Báo cáo kiểm tra phương tiện trước hoặc sau hành trình. */
export interface DvirReport extends AuditableEntity {
  id: string;
  truckId: string;
  driverId: string;
  type: DvirReportType;
  status: DvirReportStatus;
  inspectionDate: string;
  location?: GeoLocation | null;
  odometerReading?: number | null;
  hasDefects: boolean;
  result?: DvirResult | null;
  driverSignature?: string | null;
  driverNotes?: string | null;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  mechanicSignature?: string | null;
  mechanicNotes?: string | null;
  defectsCorrected?: boolean | null;
  tripId?: string | null;
}

/** Khiếm khuyết phương tiện được ghi nhận trong DVIR. */
export interface DvirDefect {
  id: string;
  dvirReportId: string;
  category: DvirDefectCategory;
  description: string;
  severity: DvirDefectSeverity;
  isCorrected: boolean;
  correctionNotes?: string | null;
  correctedAt?: string | null;
  correctedById?: string | null;
}

/** DVIR kèm xe, tài xế, hành trình và các khiếm khuyết. */
export interface DvirReportWithRelations extends DvirReport {
  truck?: Truck;
  driver?: Employee;
  reviewedBy?: Employee | null;
  trip?: Trip | null;
  defects?: DvirDefect[];
}
