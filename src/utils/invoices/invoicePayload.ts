/** Dựng số tiền của hóa đơn từ form; backend từ chối khi tổng khác trước thuế cộng thuế. */
import Decimal from "decimal.js";

import { DEFAULT_CURRENCY } from "@/constants/currency";
import { currencyFractionDigits } from "@/utils/formatters/money";

type Values = Record<string, unknown>;

/**
 * BUG-02: hóa đơn mới luôn là nháp. Phát hành và thu tiền đi qua lệnh nghiệp vụ riêng,
 * không chọn trạng thái lúc tạo.
 */
export const NEW_INVOICE_STATUS = "DRAFT";

const toAmount = (value: unknown, currency: string): Decimal =>
  new Decimal(typeof value === "number" || (typeof value === "string" && value !== "") ? value : 0)
    .toDecimalPlaces(currencyFractionDigits(currency));

/** Các mức thuế giá trị gia tăng đang dùng, tính bằng phần trăm. */
export const TAX_RATES = [0, 5, 8, 10] as const;

/** Tiền thuế của một mức, làm tròn theo số lẻ của loại tiền. */
export const taxOf = (subtotal: unknown, rate: number, currency: string): number =>
  toAmount(toAmount(subtotal, currency).times(rate).dividedBy(100).toNumber(), currency).toNumber();

/** Mức thuế khớp đúng với tiền thuế đã nhập; không có thì là thuế tự nhập. */
export const taxRateOf = (subtotal: unknown, tax: unknown, currency: string): number | undefined =>
  TAX_RATES.find((rate) => taxOf(subtotal, rate, currency) === toAmount(tax, currency).toNumber());

/** Giá trị form → payload: cả ba số tiền cùng một loại tiền, tổng luôn bằng trước thuế cộng thuế. */
export const toInvoiceApi = (values: Values) => {
  const currency = String(values.subtotalCurrency || DEFAULT_CURRENCY);
  const subtotal = toAmount(values.subtotalAmount, currency);
  const tax = toAmount(values.taxTotalAmount, currency);

  return {
    ...values,
    subtotalAmount: subtotal.toNumber(),
    subtotalCurrency: currency,
    taxTotalAmount: tax.toNumber(),
    taxTotalCurrency: currency,
    totalAmount: subtotal.plus(tax).toNumber(),
    totalCurrency: currency,
  };
};
