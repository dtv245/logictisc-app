/** Số tiền và bước của bảng lương, đúng số backend trả; phần chưa tính được thì để trống, không coi là 0. */
import Decimal from "decimal.js";

import type { PayrollItem } from "@/types/payroll/payroll.dto";
import { toMoneyDecimal } from "@/utils/formatters/money";

type Amount = Decimal | null;

export interface PayrollAmounts {
  /** Bảo hiểm, thuế và các khoản trừ khác cộng lại. */
  deductions: Amount;
  gross: Amount;
  incomeTax: Amount;
  insurance: Amount;
  net: Amount;
  other: Amount;
  reimbursement: Amount;
}

const readAmount = (value: number | string | null | undefined): Amount => {
  if (value === null || value === undefined || value === "") return null;
  try {
    return toMoneyDecimal(value);
  } catch {
    return null;
  }
};

/** Cộng các số tiền; thiếu một số thì chưa cộng được. */
export const addAmounts = (values: readonly Amount[]): Amount => {
  const known = values.filter((value) => value !== null);
  return known.length > 0 && known.length === values.length ? Decimal.sum(...known) : null;
};

/** Các khoản trên phiếu lương; thuế, bảo hiểm và thực nhận chỉ có khi backend đã tính được. */
export const payrollAmounts = (
  item: Pick<
    PayrollItem,
    "grossAmount" | "incomeTaxAmount" | "insuranceAmount" | "netAmount" | "otherDeductionAmount" | "reimbursementAmount" | "taxAvailability"
  >,
): PayrollAmounts => {
  const isCalculated = item.taxAvailability === "AVAILABLE";
  const incomeTax = isCalculated ? readAmount(item.incomeTaxAmount) : null;
  const insurance = isCalculated ? readAmount(item.insuranceAmount) : null;
  const other = readAmount(item.otherDeductionAmount);
  return {
    deductions: addAmounts([incomeTax, insurance, other]),
    gross: readAmount(item.grossAmount),
    incomeTax,
    insurance,
    net: isCalculated ? readAmount(item.netAmount) : null,
    other,
    reimbursement: readAmount(item.reimbursementAmount),
  };
};

export const payrollTotal = (items: readonly PayrollItem[], field: keyof PayrollAmounts): Amount =>
  addAmounts(items.map((item) => payrollAmounts(item)[field]));

/** Bước đang làm trong năm bước: tính, gửi duyệt, duyệt, khóa sổ, chi trả; 5 là đã xong cả. */
const STEP_OF: Readonly<Record<string, number>> = {
  APPROVED: 3,
  CALCULATED: 1,
  COMPLETED: 5,
  DRAFT: 0,
  IN_REVIEW: 2,
  LOCKED: 4,
  PAYMENT_SCHEDULED: 4,
  VALIDATION_REQUIRED: 0,
};

export const payrollStep = (status: string): number | undefined => STEP_OF[status];

/** Đã khóa sổ thì có phiếu lương và trả tiền được. */
export const isPayrollLocked = (status: string): boolean => (payrollStep(status) ?? 0) >= 4;

/** Kỳ lương đúng một tháng dương lịch, để gọi tên theo tháng. */
export const isFullMonth = ({ endDate, startDate }: { endDate: string; startDate: string }): boolean => {
  const [year, month, day] = startDate.split("-").map(Number);
  if (day !== 1) return false;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return endDate === `${startDate.slice(0, 8)}${String(lastDay).padStart(2, "0")}`;
};

/** Mã bảng lương nằm trong địa chỉ trang, trong số bảng lương (PR-...) hoặc đứng một mình. */
export const findPayrollId = (text: string): string | undefined =>
  /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i.exec(text)?.[0].toLowerCase();
