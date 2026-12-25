/**
 * Mức lương trong hồ sơ tài xế. Với hình thức theo quãng đường, backend lưu tiền trên
 * một dặm còn form và màn chi tiết dùng tiền trên một km. Các hình thức khác giữ nguyên số.
 */
import { DEFAULT_CURRENCY } from "@/constants/currency";
import { currencyFractionDigits } from "@/utils/formatters/money";
import { perKmToPerMile, perMileToPerKm } from "@/utils/payRateUnits";
import { isStatus } from "@/utils/statusMatch";

/** `salaryAmount` của backend giữ 2 số lẻ. */
const SALARY_DIGITS = 2;

export const SALARY_TYPES = ["PER_MILE", "PER_TRIP", "HOURLY", "MONTHLY"] as const;

const SALARY_UNITS: Record<string, string> = {
  PER_MILE: "km",
  PER_TRIP: "chuyến",
  HOURLY: "giờ",
  MONTHLY: "tháng",
};

/** Mức lương được tính trên đơn vị nào: "km", "chuyến", "giờ", "tháng". */
export const salaryUnit = (salaryType: unknown): string | undefined =>
  SALARY_UNITS[String(salaryType ?? "").toUpperCase()];

interface SalaryFields {
  salaryAmount?: number | string | null;
  salaryCurrency?: string | null;
  salaryType?: string | null;
}

/** Mức lương theo đơn vị người dùng thấy; `undefined` khi chưa có số. */
const displayAmount = ({ salaryAmount, salaryCurrency, salaryType }: SalaryFields): number | undefined => {
  if (salaryAmount === null || salaryAmount === undefined || salaryAmount === "") return undefined;
  const amount = Number(salaryAmount);
  if (!Number.isFinite(amount)) return undefined;
  return isStatus(salaryType, "PER_MILE")
    ? perMileToPerKm(amount, currencyFractionDigits(salaryCurrency || DEFAULT_CURRENCY))
    : amount;
};

/** Ví dụ "3.000 VND/km"; `null` khi hồ sơ chưa có mức lương. */
export const formatDriverSalary = (driver: SalaryFields): string | null => {
  const amount = displayAmount(driver);
  if (amount === undefined) return null;
  const currency = driver.salaryCurrency?.trim().toUpperCase();
  const unit = salaryUnit(driver.salaryType);
  return [
    new Intl.NumberFormat("vi-VN").format(amount),
    [currency, unit].filter(Boolean).join("/"),
  ].filter(Boolean).join(" ");
};

/** Bản ghi backend → giá trị form. */
export const fromDriverApi = (record: Record<string, unknown>): Record<string, unknown> => {
  const salaryAmount = displayAmount(record as SalaryFields);
  return salaryAmount === undefined ? record : { ...record, salaryAmount };
};

/**
 * Giá trị form → payload backend. `record` là bản ghi đang sửa: mức lương chưa bị đổi thì
 * gửi lại đúng số backend đang lưu, tránh lệch dần vì làm tròn hai chiều.
 */
export const toDriverApi = (
  values: Record<string, unknown>,
  record?: Record<string, unknown>,
): Record<string, unknown> => {
  const { salaryAmount, salaryCurrency, salaryType } = values as SalaryFields;
  if (!isStatus(salaryType, "PER_MILE") || salaryAmount === null || salaryAmount === undefined) return values;

  const isUnchanged =
    record !== undefined &&
    isStatus(record.salaryType, "PER_MILE") &&
    record.salaryCurrency === salaryCurrency &&
    displayAmount(record as SalaryFields) === Number(salaryAmount);
  return {
    ...values,
    salaryAmount: isUnchanged ? record.salaryAmount : perKmToPerMile(salaryAmount, SALARY_DIGITS),
  };
};
