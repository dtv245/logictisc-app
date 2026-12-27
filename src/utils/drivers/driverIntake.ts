/**
 * Thêm tài xế: một form gồm nhiều nhóm, mỗi nhóm là một API. Tệp này tách form thành từng lần
 * gửi và cho biết hồ sơ đã đủ để nhận chuyến chưa.
 */
import type { Dayjs } from "dayjs";

import { DRIVER_RECORD_SECTIONS, type DriverRecordField, type DriverSectionKey } from "@/constants/driverRecords";
import { toFormValues, toRequestBody } from "@/utils/drivers/driverRecordValues";
import { toDriverApi } from "@/utils/drivers/driverSalary";

type Values = Record<string, unknown>;

/** Ô của từng nhóm hiện trên form; các ô còn lại bổ sung sau ở hồ sơ. */
const INTAKE_FIELDS = {
  "bank-accounts": ["bankName", "accountNumber", "accountHolderName"],
  contracts: ["contractType", "contractNumber", "signedDate", "effectiveDate", "expiryDate"],
  "emergency-contacts": ["fullName", "relationship", "phoneNumber"],
  "health-checks": ["checkedDate", "expiryDate", "facility", "conclusion"],
  licenses: ["licenseClass", "licenseNumber", "issuedDate", "expiryDate"],
  profile: ["dateOfBirth", "nationalIdNumber", "personalTaxCode", "permanentAddress"],
} as const satisfies Partial<Record<DriverSectionKey, readonly string[]>>;

/** Ba nhóm đều có ngày hết hạn, nên ghi rõ của giấy nào. */
const LABELS: Readonly<Record<string, string>> = {
  "contracts.expiryDate": "contractExpiryDate",
  "health-checks.expiryDate": "healthExpiryDate",
  "licenses.expiryDate": "licenseExpiryDate",
};

export type IntakeSection = keyof typeof INTAKE_FIELDS;
/** Thứ tự gửi: giấy tờ để nhận chuyến trước. */
export const INTAKE_SECTIONS: readonly IntakeSection[] = [
  "profile", "licenses", "health-checks", "contracts", "bank-accounts", "emergency-contacts",
];

export interface DriverIntakeValues extends Values {
  defaultVehicleId?: string;
  email?: string;
  fullName?: string;
  groups?: Partial<Record<IntakeSection, Values>>;
  joinedDate?: string;
  phoneNumber?: string;
}

export const intakeFields = (section: IntakeSection): DriverRecordField[] =>
  INTAKE_FIELDS[section].flatMap((key) => {
    const field = DRIVER_RECORD_SECTIONS[section].fields.find((item) => item.key === key);
    return field ? [{ ...field, label: LABELS[`${section}.${key}`] }] : [];
  });

export const hasValue = (value: unknown): boolean =>
  value !== undefined && value !== null && (typeof value !== "string" || value.trim() !== "");

export const isGroupFilled = (group: Values | undefined): boolean => Object.values(group ?? {}).some(hasValue);

/** Người Việt viết tên ở cuối: "Huỳnh Tấn Phát" có họ và tên đệm là "Huỳnh Tấn", tên là "Phát". */
export const splitFullName = (fullName = ""): { firstName: string; lastName: string } => {
  const words = fullName.trim().split(/\s+/);
  return { firstName: words.slice(0, -1).join(" "), lastName: words.at(-1) ?? "" };
};

/** Phần gửi để tạo tài xế. */
export const driverBody = (values: DriverIntakeValues): Values =>
  toDriverApi({
    email: values.email?.trim(),
    joinedDate: values.joinedDate,
    phoneNumber: values.phoneNumber?.trim(),
    salaryAmount: values.salaryAmount,
    salaryCurrency: values.salaryCurrency,
    salaryType: values.salaryType,
    status: "ACTIVE",
    ...splitFullName(values.fullName),
  });

/** Thân yêu cầu của một nhóm. Liên hệ và tài khoản nhập ở đây là cái đầu tiên nên là cái chính. */
export const groupBody = (section: IntakeSection, group: Values): Values => {
  const { fields } = DRIVER_RECORD_SECTIONS[section];
  const isFirst = fields.some(({ key }) => key === "primary") ? { primary: true } : {};
  return toRequestBody(fields, { ...toFormValues(fields, undefined), ...group, ...isFirst }, undefined);
};

export type IntakeCheckKey = "contract" | "health" | "license" | "licenseClass" | "licenseExpiry" | "person";
export interface IntakeCheck {
  key: IntakeCheckKey;
  /** `bad`: có nhập nhưng không dùng được, ví dụ giấy đã hết hạn. */
  state: "bad" | "missing" | "ok";
}

interface ChecklistOptions {
  canViewHr: boolean;
  /** Bằng chưa đủ hạng cho xe đang chọn. */
  isClassTooLow: boolean;
  today: Dayjs;
}

export const intakeChecklist = (
  { email, fullName, groups = {}, phoneNumber }: DriverIntakeValues,
  { canViewHr, isClassTooLow, today }: ChecklistOptions,
): IntakeCheck[] => {
  const { contracts = {}, "health-checks": health = {}, licenses = {} } = groups;
  const hasAll = (...values: unknown[]) => values.every(hasValue);
  const inDate = (value: unknown): IntakeCheck["state"] => {
    if (!hasValue(value)) return "missing";
    return (value as Dayjs).isBefore(today, "day") ? "bad" : "ok";
  };
  const healthState = () => {
    if (!hasAll(health.checkedDate, health.facility, health.conclusion)) return "missing";
    return health.conclusion === "UNFIT" ? "bad" : inDate(health.expiryDate);
  };
  const hasContract = hasAll(contracts.contractType, contracts.contractNumber, contracts.signedDate, contracts.effectiveDate);

  return [
    { key: "person", state: hasAll(fullName, phoneNumber, email) ? "ok" : "missing" },
    isClassTooLow
      ? { key: "licenseClass", state: "bad" }
      : { key: "license", state: hasAll(licenses.licenseClass, licenses.licenseNumber, licenses.issuedDate) ? "ok" : "missing" },
    { key: "licenseExpiry", state: inDate(licenses.expiryDate) },
    { key: "health", state: healthState() },
    ...(canViewHr ? [{ key: "contract" as const, state: hasContract ? ("ok" as const) : ("missing" as const) }] : []),
  ];
};
