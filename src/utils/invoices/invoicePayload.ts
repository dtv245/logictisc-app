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
