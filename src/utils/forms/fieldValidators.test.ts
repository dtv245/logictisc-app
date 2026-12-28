import { describe, expect, it } from "vitest";

import {
  isValidPhoneNumber,
  isValidVietnamTaxId,
  isVietnamCountry,
  numberRangeRule,
  phoneNumberRule,
  positiveNumberRule,
  vietnamTaxIdRule,
  vinWarningRule,
} from "@/utils/forms/fieldValidators";

const runRule = async (rule: { validator?: (r: unknown, v: unknown) => Promise<void> }, value: unknown) => {
  await rule.validator?.({}, value);
};

describe("fieldValidators (L-14)", () => {
  it("validates phone numbers (8-15 digits, only allowed punctuation)", () => {
    expect(isValidPhoneNumber("0901 234 567")).toBe(true);
    expect(isValidPhoneNumber("+84 (28) 3822-1234")).toBe(true);
    expect(isValidPhoneNumber("028.3822.1234")).toBe(true);
    expect(isValidPhoneNumber("abc phone")).toBe(false);
    expect(isValidPhoneNumber("1234567")).toBe(false);
    expect(isValidPhoneNumber("1234567890123456")).toBe(false);
  });

  it("validates Vietnam tax IDs when country is VN/Việt Nam/empty, skips for foreign countries", async () => {
    expect(isValidVietnamTaxId("0312345678")).toBe(true);
    expect(isValidVietnamTaxId("031234567890")).toBe(true);
    expect(isValidVietnamTaxId("0312345678-001")).toBe(true);
    expect(isValidVietnamTaxId("abc")).toBe(false);
    expect(isValidVietnamTaxId("031234567")).toBe(false);

    expect(isVietnamCountry("VN")).toBe(true);
    expect(isVietnamCountry("Việt Nam")).toBe(true);
    expect(isVietnamCountry(undefined)).toBe(true);
    expect(isVietnamCountry("US")).toBe(false);
    expect(isVietnamCountry("Japan")).toBe(false);

    const vnRule = vietnamTaxIdRule(() => "Việt Nam", "MST sai") as { validator: (r: unknown, v: unknown) => Promise<void> };
    await expect(runRule(vnRule, "abc")).rejects.toThrow("MST sai");
    await expect(runRule(vnRule, "0312345678-001")).resolves.toBeUndefined();

    const usRule = vietnamTaxIdRule(() => "United States", "MST sai") as { validator: (r: unknown, v: unknown) => Promise<void> };
    await expect(runRule(usRule, "EIN-99-1234567")).resolves.toBeUndefined();
  });

  it("warns on non-17-char VIN without blocking (warningOnly)", async () => {
    const rule = vinWarningRule("VIN 17 ký tự") as { warningOnly?: boolean; validator: (r: unknown, v: unknown) => Promise<void> };
    expect(rule.warningOnly).toBe(true);
    await expect(runRule(rule, "SHORT")).rejects.toThrow("VIN 17 ký tự");
    await expect(runRule(rule, "RLHFG8JM7H1002904")).resolves.toBeUndefined();
    await expect(runRule(rule, "")).resolves.toBeUndefined();
  });

  it("enforces positive numbers and range bounds via rules instead of silent clamping", async () => {
    const pos = positiveNumberRule("> 0") as { validator: (r: unknown, v: unknown) => Promise<void> };
    await expect(runRule(pos, 0)).rejects.toThrow("> 0");
    await expect(runRule(pos, -5)).rejects.toThrow("> 0");
    await expect(runRule(pos, 0.1)).resolves.toBeUndefined();
    await expect(runRule(pos, undefined)).resolves.toBeUndefined();

    const yearRule = numberRangeRule({ min: 1990, max: 2027, message: "1990-2027" }) as {
      validator: (r: unknown, v: unknown) => Promise<void>;
    };
    await expect(runRule(yearRule, 1800)).rejects.toThrow("1990-2027");
    await expect(runRule(yearRule, 2026)).resolves.toBeUndefined();

    const phone = phoneNumberRule("SĐT sai") as { validator: (r: unknown, v: unknown) => Promise<void> };
    await expect(runRule(phone, "abc phone")).rejects.toThrow("SĐT sai");
    await expect(runRule(phone, "0901 234 567")).resolves.toBeUndefined();
  });
});
