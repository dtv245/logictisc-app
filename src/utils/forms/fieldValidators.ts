import type { RuleObject } from "antd/es/form";

import { normalizeLocationText } from "@/utils/geo/addressCatalog";

const PHONE_ALLOWED_PATTERN = /^[\d\s+.\-()]+$/;
const VIETNAM_TAX_ID_PATTERN = /^(?:\d{10}|\d{12}|\d{10}-\d{3})$/;
const VIETNAM_COUNTRY_ALIASES = new Set(["vn", "vnm", "vietnam", "viet nam"]);

/** Điện thoại hợp lệ: chỉ gồm số, khoảng trắng, dấu + . - ( ) và có 8 đến 15 chữ số (L-14). */
export const isValidPhoneNumber = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (!PHONE_ALLOWED_PATTERN.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "").length;
  return digits >= 8 && digits <= 15;
};

/** Trả về true khi quốc gia đang trống (mặc định trong nước) hoặc là Việt Nam. */
export const isVietnamCountry = (country: unknown): boolean => {
  if (country === undefined || country === null) return true;
  const normalized = normalizeLocationText(String(country));
  if (!normalized) return true;
  return VIETNAM_COUNTRY_ALIASES.has(normalized);
};

/** Mã số thuế Việt Nam: 10 số, 12 số, hoặc 10 số kèm dấu - và 3 số (L-14). */
export const isValidVietnamTaxId = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return VIETNAM_TAX_ID_PATTERN.test(trimmed);
};

export const phoneNumberRule = (message: string): RuleObject => ({
  validator: async (_, value: unknown) => {
    if (value === undefined || value === null || String(value).trim() === "") return;
    if (!isValidPhoneNumber(String(value))) {
      throw new Error(message);
    }
  },
});

export const vietnamTaxIdRule = (getCountry: () => unknown, message: string): RuleObject => ({
  validator: async (_, value: unknown) => {
    if (value === undefined || value === null || String(value).trim() === "") return;
    if (!isVietnamCountry(getCountry())) return;
    if (!isValidVietnamTaxId(String(value))) {
      throw new Error(message);
    }
  },
});

/** Số khung xe thường có 17 ký tự; chỉ nhắc cảnh báo (`warningOnly`), không chặn lưu (L-14). */
export const vinWarningRule = (message: string): RuleObject => ({
  validator: async (_, value: unknown) => {
    if (value === undefined || value === null) return;
    const trimmed = String(value).trim();
    if (!trimmed) return;
    if (trimmed.length !== 17) {
      throw new Error(message);
    }
  },
  warningOnly: true,
});

/** Yêu cầu số > 0 khi đã nhập (không đổi ngầm giá trị người dùng gõ). */
export const positiveNumberRule = (message: string): RuleObject => ({
  validator: async (_, value: unknown) => {
    if (value === undefined || value === null || value === "") return;
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      throw new Error(message);
    }
  },
});

/** Kiểm tra khoảng giá trị [min, max] bằng rule thay vì kẹp ngầm `min`/`max` trên ô nhập (L-14). */
export const numberRangeRule = ({
  max,
  message,
  min,
}: {
  max?: number;
  message: string;
  min?: number;
}): RuleObject => ({
  validator: async (_, value: unknown) => {
    if (value === undefined || value === null || value === "") return;
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) throw new Error(message);
    if (min !== undefined && numeric < min) throw new Error(message);
    if (max !== undefined && numeric > max) throw new Error(message);
  },
});
