import { describe, expect, it } from "vitest";

import type { Customer } from "@/types/customers/customer.types";
import { billingAddressText, customerBillingAddress, isBillingAddressComplete } from "@/utils/payments/billingAddress";

const customer = { addressCity: "Dĩ An", addressCountry: "Việt Nam", addressLine1: " KCN Sóng Thần 1 ", addressLine2: null, addressState: "Bình Dương", addressZipCode: "75000" } as unknown as Customer;

describe("billingAddress", () => {
  it("lấy địa chỉ của khách, thiếu dòng 2 vẫn đủ để ghi phiếu", () => {
    const address = customerBillingAddress(customer);
    expect(isBillingAddressComplete(address)).toBe(true);
    expect(billingAddressText(address)).toBe("KCN Sóng Thần 1, Dĩ An, Bình Dương, 75000, Việt Nam");
  });

  it("thiếu mã bưu chính thì chưa đủ", () => {
    expect(isBillingAddressComplete(customerBillingAddress({ ...customer, addressZipCode: "" }))).toBe(false);
  });
});
