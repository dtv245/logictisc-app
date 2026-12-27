/** Các nhóm giấy tờ trong hồ sơ tài xế và ô nhập của từng nhóm, đúng ràng buộc của backend. */
import type { DriverProfileRecordKey } from "@/types/drivers/driver-profile.types";

export type DriverRecordFieldKind =
  | "boolean"
  | "currency"
  | "date"
  | "datetime"
  /** Ngày, nhưng backend lưu kèm giờ: gửi 0 giờ theo giờ Việt Nam. */
  | "day"
  | "document"
  /** Không hiện trên form, nhưng khi sửa phải gửi lại đúng giá trị đang lưu vì PUT ghi đè cả bản ghi. */
  | "hidden"
  /** Hạng bằng lái: gợi ý các hạng thường gặp, vẫn gõ được hạng khác. */
  | "licenseClass"
  | "money"
  | "number"
  | "select"
  | "text"
  | "textarea"
  | "trip"
  | "truck"
  | "yesNo";

export interface DriverRecordField {
  key: string;
  /** Chỉ hỏi khi ô có/không này được trả lời là "có"; trả lời "không" thì gửi trống. */
  dependsOn?: string;
  kind?: DriverRecordFieldKind;
  /** Giá trị điền sẵn khi thêm mới. */
  initial?: boolean | number | string;
  /**
   * Backend trả số này đã che và khi sửa thì ghi đè bằng đúng chuỗi nhận được; gửi trống mới giữ
   * số đang lưu. Vì vậy số chưa đổi phải gửi trống, không gửi lại chuỗi đã che.
   */
  blankKeepsStored?: boolean;
  editOnly?: boolean;
  /** Khóa tên ô, dùng khi tên theo `key` dễ lẫn với ô của nhóm khác trên cùng form. */
  label?: string;
  max?: number;
  maxLength?: number;
  min?: number;
  options?: readonly string[];
  pastOrPresent?: boolean;
  pattern?: RegExp;
  precision?: number;
  required?: boolean;
}

export type DriverSectionKey = "operational-status" | "profile" | DriverProfileRecordKey;
export type SensitiveSectionKey = "bank-accounts" | "dependents" | "insurances" | "licenses" | "profile";

export interface DriverRecordSection {
  fields: readonly DriverRecordField[];
  /** Hồ sơ nhân sự: chỉ người có quyền xem hồ sơ lương mới đọc và sửa được. */
  isHr?: boolean;
}

/** Các số luôn được che, chỉ quản trị viên xem được số đầy đủ. */
export const SENSITIVE_FIELDS: readonly string[] = [
  "nationalIdNumber",
  "personalTaxCode",
  "licenseNumber",
  "socialInsuranceNumber",
  "healthInsuranceCardNumber",
  "taxCode",
  "accountNumber",
];

export const SENSITIVE_SECTIONS: readonly DriverSectionKey[] = [
  "bank-accounts", "dependents", "insurances", "licenses", "profile",
] satisfies readonly SensitiveSectionKey[];

const NATIONAL_ID = /^(?:[0-9]{9}|[0-9]{12}|\*{4}[0-9]{4})$/;
const TAX_CODE = /^(?:[0-9]{10}|[0-9]{13}|\*{4}[0-9]{4})$/;
const INSURANCE_NUMBER = /^(?:[A-Za-z0-9 -]{8,20}|\*{4}[A-Za-z0-9]{4})$/;
const BANK_ACCOUNT = /^(?:[A-Za-z0-9 -]{8,34}|\*{4}[A-Za-z0-9]{4})$/;

const ACTIVE: DriverRecordField = { key: "active", kind: "boolean", editOnly: true };
const DOCUMENT: DriverRecordField = { key: "documentId", kind: "document" };
const PRIMARY: DriverRecordField = { key: "primary", kind: "boolean", initial: false };

export const DRIVER_RECORD_SECTIONS: Record<DriverSectionKey, DriverRecordSection> = {
  profile: {
    fields: [
      { key: "dateOfBirth", kind: "date", pastOrPresent: true },
      { key: "gender", kind: "select", options: ["MALE", "FEMALE", "OTHER", "UNSPECIFIED"] },
      { key: "nationality", maxLength: 80 },
      { key: "maritalStatus", kind: "select", options: ["SINGLE", "MARRIED", "DIVORCED", "WIDOWED", "OTHER"] },
      { key: "educationLevel", maxLength: 80 },
      { key: "hometown", maxLength: 255 },
      { key: "nationalIdNumber", maxLength: 12, pattern: NATIONAL_ID },
      { key: "nationalIdIssuedDate", kind: "date", pastOrPresent: true },
      { key: "nationalIdIssuedPlace", maxLength: 255 },
      { key: "personalTaxCode", maxLength: 13, pattern: TAX_CODE },
      { key: "permanentAddress", kind: "textarea", maxLength: 1000 },
      { key: "temporaryAddress", kind: "textarea", maxLength: 1000 },
      { key: "avatarUrl", kind: "hidden" },
    ],
  },
  "operational-status": {
    fields: [
      {
        key: "availability", kind: "select", required: true,
        options: ["AVAILABLE", "ON_TRIP", "OFF_DUTY", "ON_LEAVE", "SUSPENDED"],
      },
      { key: "leaveBalanceDays", kind: "number", min: 0, precision: 2 },
      { key: "defaultVehicleId", kind: "truck" },
      { key: "lastKnownLatitude", kind: "hidden" },
      { key: "lastKnownLongitude", kind: "hidden" },
      { key: "lastKnownAt", kind: "hidden" },
    ],
  },
  "emergency-contacts": {
    fields: [
      { key: "fullName", required: true, maxLength: 255 },
      { key: "relationship", required: true, maxLength: 64 },
      { key: "phoneNumber", required: true, maxLength: 24, pattern: /^\+?[0-9().\-\s]{8,24}$/ },
      { key: "address", kind: "textarea", maxLength: 1000 },
      PRIMARY,
      ACTIVE,
    ],
  },
  licenses: {
    fields: [
      { key: "licenseClass", kind: "licenseClass", required: true, maxLength: 64 },
      { key: "licenseNumber", required: true, maxLength: 64, blankKeepsStored: true },
      { key: "issuedDate", kind: "day", required: true, pastOrPresent: true },
      { key: "expiryDate", kind: "day", required: true },
      { key: "issuedPlace", maxLength: 255 },
      { key: "issuingCountry", required: true, maxLength: 2, pattern: /^[A-Za-z]{2}$/, initial: "VN" },
      { key: "issuingRegion", maxLength: 64 },
      { key: "remainingPoints", kind: "number", min: 0, max: 12, precision: 0 },
      { key: "medicalCertificateExpiryDate", kind: "day" },
      { key: "endorsements", kind: "textarea", maxLength: 1000 },
      DOCUMENT,
      { key: "frontImageDocumentId", kind: "document" },
      { key: "backImageDocumentId", kind: "document" },
      ACTIVE,
    ],
  },
  "health-checks": {
    fields: [
      { key: "checkedDate", kind: "date", required: true, pastOrPresent: true },
      { key: "expiryDate", kind: "date", required: true },
      { key: "facility", required: true, maxLength: 255 },
      { key: "conclusion", kind: "select", required: true, options: ["FIT", "UNFIT"] },
      DOCUMENT,
      ACTIVE,
    ],
  },
  certifications: {
    fields: [
      {
        key: "type", kind: "select", required: true,
        options: ["TRANSPORT_OPERATIONS", "SAFETY", "DANGEROUS_GOODS", "OTHER"],
      },
      { key: "name", required: true, maxLength: 255 },
      { key: "issuedDate", kind: "date", required: true, pastOrPresent: true },
      { key: "expiryDate", kind: "date" },
      { key: "issuer", maxLength: 255 },
      DOCUMENT,
      ACTIVE,
    ],
  },
  contracts: {
    isHr: true,
    fields: [
      { key: "contractNumber", required: true, maxLength: 100 },
      { key: "contractType", kind: "select", required: true, options: ["PROBATION", "FIXED_TERM", "INDEFINITE"] },
      { key: "signedDate", kind: "date", required: true },
      { key: "effectiveDate", kind: "date", required: true },
      { key: "expiryDate", kind: "date" },
      { key: "terminationDate", kind: "date" },
      { key: "terminationReason", kind: "textarea", maxLength: 1000 },
      DOCUMENT,
      ACTIVE,
    ],
  },
  insurances: {
    isHr: true,
    fields: [
      { key: "socialInsuranceNumber", maxLength: 20, pattern: INSURANCE_NUMBER },
      { key: "healthInsuranceCardNumber", maxLength: 20, pattern: INSURANCE_NUMBER },
      { key: "participationStartDate", kind: "date", required: true },
      { key: "participationEndDate", kind: "date" },
      { key: "healthInsuranceExpiryDate", kind: "date" },
      { key: "registeredClinic", maxLength: 255 },
      { key: "socialInsuranceStatus", maxLength: 32 },
      { key: "healthInsuranceStatus", maxLength: 32 },
      { key: "unemploymentInsuranceStatus", maxLength: 32 },
      { key: "insuredSalary", kind: "money" },
      { key: "note", kind: "textarea", maxLength: 1000 },
      ACTIVE,
    ],
  },
  dependents: {
    isHr: true,
    fields: [
      { key: "fullName", required: true, maxLength: 255 },
      { key: "relationship", required: true, maxLength: 64 },
      { key: "dateOfBirth", kind: "date", pastOrPresent: true },
      { key: "nationalIdNumber", maxLength: 12, pattern: NATIONAL_ID },
      { key: "taxCode", maxLength: 13, pattern: TAX_CODE },
      { key: "deductionStartDate", kind: "date" },
      { key: "deductionEndDate", kind: "date" },
      ACTIVE,
    ],
  },
  "bank-accounts": {
    isHr: true,
    fields: [
      { key: "bankName", required: true, maxLength: 128 },
      { key: "accountNumber", required: true, maxLength: 34, pattern: BANK_ACCOUNT },
      { key: "accountHolderName", required: true, maxLength: 255 },
      PRIMARY,
      ACTIVE,
    ],
  },
  violations: {
    fields: [
      { key: "violationDate", kind: "datetime", required: true },
      { key: "violationType", required: true, maxLength: 100 },
      { key: "description", kind: "textarea", required: true, maxLength: 4000 },
      { key: "fineAmount", kind: "money" },
      { key: "fineCurrency", kind: "currency", initial: "VND" },
      { key: "tripId", kind: "trip" },
      {
        key: "resolutionStatus", kind: "select", required: true, initial: "OPEN",
        options: ["OPEN", "UNDER_REVIEW", "RESOLVED", "DISPUTED", "CANCELLED"],
      },
      DOCUMENT,
      ACTIVE,
    ],
  },
  accidents: {
    fields: [
      { key: "accidentDateTime", kind: "datetime", required: true },
      { key: "accidentType", required: true, maxLength: 100 },
      { key: "truckId", kind: "truck", required: true },
      { key: "tripId", kind: "trip" },
      { key: "severity", required: true, maxLength: 50 },
      {
        key: "status", kind: "select", required: true, initial: "REPORTED",
        options: ["REPORTED", "UNDER_REVIEW", "RESOLVED", "CLOSED", "CANCELLED"],
      },
      { key: "address", kind: "textarea", maxLength: 500 },
      { key: "latitude", kind: "number", required: true, min: -90, max: 90 },
      { key: "longitude", kind: "number", required: true, min: -180, max: 180 },
      { key: "anyInjuries", kind: "yesNo", required: true },
      { key: "numberOfInjuries", kind: "number", min: 0, precision: 0, dependsOn: "anyInjuries" },
      { key: "injuryDescription", kind: "textarea", maxLength: 2000, dependsOn: "anyInjuries" },
      { key: "vehicleDamaged", kind: "yesNo", required: true },
      { key: "vehicleDrivable", kind: "yesNo", required: true },
      { key: "estimatedDamageCost", kind: "money", dependsOn: "vehicleDamaged" },
      { key: "vehicleDamageDescription", kind: "textarea", maxLength: 2000, dependsOn: "vehicleDamaged" },
      { key: "policeReportFiled", kind: "yesNo", required: true },
      { key: "policeReportNumber", maxLength: 100, dependsOn: "policeReportFiled" },
      { key: "insuranceNotified", kind: "yesNo", required: true },
      { key: "insuranceNotifiedAt", kind: "datetime", dependsOn: "insuranceNotified" },
      { key: "insuranceClaimNumber", maxLength: 100, dependsOn: "insuranceNotified" },
      { key: "weatherConditions", maxLength: 200 },
      { key: "roadConditions", maxLength: 200 },
      { key: "description", kind: "textarea", maxLength: 4000 },
      DOCUMENT,
    ],
  },
};
