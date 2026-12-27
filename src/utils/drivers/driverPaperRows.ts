/** Gộp năm loại giấy tờ của tài xế thành một bảng: giấy đang dùng trước, sắp hết hạn trước. */
import type {
  DriverCertificationView,
  DriverExpiryStatus,
  DriverHealthCheckView,
  DriverInsuranceView,
  DriverLicenseView,
  EmploymentContractView,
} from "@/types/drivers/driver-profile.types";
import type { DriverRecordRow } from "@/utils/drivers/driverRecordValues";
import { maskedNumber } from "@/utils/drivers/driverRecordValues";

export type PaperSection = "certifications" | "contracts" | "health-checks" | "insurances" | "licenses";

export interface DriverPapers {
  certifications?: readonly DriverCertificationView[];
  contracts?: readonly EmploymentContractView[];
  "health-checks"?: readonly DriverHealthCheckView[];
  insurances?: readonly DriverInsuranceView[];
  licenses?: readonly DriverLicenseView[];
}

export interface DriverPaperRow {
  active: boolean;
  expiryDate: string | null;
  expiryStatus: DriverExpiryStatus | null;
  issuedDate: string;
  key: string;
  number?: string;
  place: string | null;
  record: DriverRecordRow;
  section: PaperSection;
  /** Tên riêng của giấy: hạng bằng, tên chứng chỉ, loại hợp đồng. */
  variant?: string;
}

const row = <TRecord extends { active: boolean; id: string }>(
  section: PaperSection,
  record: TRecord,
  values: Omit<DriverPaperRow, "active" | "key" | "record" | "section">,
): DriverPaperRow => ({
  ...values,
  active: record.active,
  key: `${section}-${record.id}`,
  record: record as unknown as DriverRecordRow,
  section,
});

export const driverPaperRows = (papers: DriverPapers): DriverPaperRow[] =>
  [
    ...(papers.licenses ?? []).map((item) =>
      row("licenses", item, {
        expiryDate: item.expiryDate,
        expiryStatus: item.expiryStatus,
        issuedDate: item.issuedDate,
        number: maskedNumber(item.licenseNumber),
        place: item.issuedPlace,
        variant: item.licenseClass,
      })),
    ...(papers["health-checks"] ?? []).map((item) =>
      row("health-checks", item, {
        expiryDate: item.expiryDate,
        expiryStatus: item.expiryStatus,
        issuedDate: item.checkedDate,
        place: item.facility,
      })),
    ...(papers.certifications ?? []).map((item) =>
      row("certifications", item, {
        expiryDate: item.expiryDate,
        expiryStatus: item.expiryStatus,
        issuedDate: item.issuedDate,
        place: item.issuer,
        variant: item.name,
      })),
    ...(papers.contracts ?? []).map((item) =>
      row("contracts", item, {
        expiryDate: item.expiryDate,
        expiryStatus: item.expiryStatus,
        issuedDate: item.signedDate,
        number: item.contractNumber,
        place: null,
        variant: item.contractType,
      })),
    ...(papers.insurances ?? []).map((item) =>
      row("insurances", item, {
        expiryDate: item.healthInsuranceExpiryDate,
        expiryStatus: item.expiryStatus,
        issuedDate: item.participationStartDate,
        number: maskedNumber(item.healthInsuranceCardNumber),
        place: item.registeredClinic,
      })),
  ].sort((left, right) => Number(right.active) - Number(left.active));

/** Giấy đang dùng mà đã hoặc sắp hết hạn, giấy gấp nhất đứng đầu. */
export const papersToRenew = (rows: readonly DriverPaperRow[]): DriverPaperRow[] =>
  rows
    .filter(({ active, expiryStatus }) => active && (expiryStatus === "EXPIRED" || expiryStatus === "EXPIRING_SOON"))
    .sort((left, right) => (left.expiryDate ?? "").localeCompare(right.expiryDate ?? ""));
