/** Địa chỉ người trả trên phiếu thu. Backend bắt buộc có đủ, nên lấy sẵn từ hồ sơ khách. */
import type { Customer } from "@/types/customers/customer.types";

const PARTS = ["Line1", "Line2", "City", "State", "ZipCode", "Country"] as const;
const REQUIRED = PARTS.filter((part) => part !== "Line2");

type BillingAddress = Record<`billingAddress${(typeof PARTS)[number]}`, string | undefined>;

const read = (source: object, field: string): string | undefined => {
  const value = (source as Record<string, unknown>)[field];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
};

export const customerBillingAddress = (customer: Customer): BillingAddress =>
  Object.fromEntries(PARTS.map((part) => [`billingAddress${part}`, read(customer, `address${part}`)])) as BillingAddress;

export const isBillingAddressComplete = (values: object): boolean =>
  REQUIRED.every((part) => read(values, `billingAddress${part}`));

/** Một dòng để đọc nhanh, bỏ phần còn trống. */
export const billingAddressText = (values: object): string =>
  PARTS.map((part) => read(values, `billingAddress${part}`)).filter(Boolean).join(", ");
