/**
 * Chính sách trả lương: backend lưu tỷ lệ 0–1 và tiền trên một dặm, còn người dùng nhập và
 * xem phần trăm và tiền trên một km.
 */
import type { TFunction } from "i18next";

import { PAY_RATES } from "@/constants/driverPayPolicy";
import type {
  DriverPayPolicyFormValues,
  DriverPayPolicyRequest,
  DriverPayPolicyView,
} from "@/types/drivers/driverPayPolicy.dto";
import { EMPTY_VALUE_PLACEHOLDER } from "@/utils/formatters/display";
import { currencyFractionDigits, formatMoney, type MoneyValue } from "@/utils/formatters/money";
import { perKmToPerMile, perMileToPerKm } from "@/utils/formatters/payRateUnits";

/**
 * Converts user percentage (0-100) to backend ratio (0.0-1.0) with max 6 decimal places.
 */
export const percentToRatio = (percent: number | null | undefined): number | null => {
  if (percent === null || percent === undefined || Number.isNaN(percent)) {
    return null;
  }
  const ratio = percent / 100;
  return Number(ratio.toFixed(6));
};

/**
 * Converts backend ratio (0.0-1.0) to user display percentage (0-100).
 */
export const ratioToPercent = (ratio: number | null | undefined): number | null => {
  if (ratio === null || ratio === undefined || Number.isNaN(ratio)) {
    return null;
  }
  return Number((ratio * 100).toFixed(4));
};

/**
 * Formats ratio as display percentage string, e.g. 0.25 -> "25%"
 */
export const formatPercentDisplay = (ratio: number | null | undefined, locale = "en-US"): string => {
  const percent = ratioToPercent(ratio);
  if (percent === null) return EMPTY_VALUE_PLACEHOLDER;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(percent)}%`;
};

/** Đơn giá theo km thường lẻ hơn tiền thông thường: 0,4039 USD/km. */
export const perKmFractionDigits = (currency: string): number => currencyFractionDigits(currency) + 2;

const perKmRate = ({ currency, perMileRate }: Pick<DriverPayPolicyView, "currency" | "perMileRate">) =>
  perMileRate === null ? null : perMileToPerKm(perMileRate, perKmFractionDigits(currency));

/** Số tiền kèm đơn vị tính, ví dụ "35.000 VND/giờ"; chưa có số thì là "—". */
export const formatRate = (
  amount: MoneyValue | null | undefined,
  { currency, fractionDigits, locale, unit }: {
    currency: string;
    /** Bỏ trống thì theo số lẻ của loại tiền. */
    fractionDigits?: number;
    locale: string;
    unit: string;
  },
): string => {
  if (amount === null || amount === undefined) return EMPTY_VALUE_PLACEHOLDER;
  const money = formatMoney(amount, {
    currency,
    currencyDisplay: "code",
    locale,
    ...(fractionDigits === undefined ? {} : { maximumFractionDigits: fractionDigits }),
  });
  return `${money}/${unit}`;
};

/** Mức trả và cơ sở tính của một chính sách, ví dụ "3.000 VND/km · Km kế hoạch". */
export const formatPayRate = (policy: DriverPayPolicyView, t: TFunction, locale: string): string => {
  const { currency, mileageBasis, payMethod, revenueBasis } = policy;
  if (payMethod === "PERCENT_REVENUE") {
    const percent = formatPercentDisplay(policy.revenuePercentage, locale);
    return revenueBasis ? `${percent} · ${t(`settlements.revenueBases.${revenueBasis}`)}` : percent;
  }

  const { field, unit } = PAY_RATES[payMethod];
  const isPerDistance = payMethod === "PER_MILE";
  const rate = formatRate(isPerDistance ? perKmRate(policy) : policy[field], {
    currency,
    locale,
    unit: t(`settlements.units.${unit}`),
    fractionDigits: isPerDistance ? perKmFractionDigits(currency) : undefined,
  });
  return isPerDistance && mileageBasis ? `${rate} · ${t(`settlements.mileageBases.${mileageBasis}`)}` : rate;
};

/** Phiên bản đang có → giá trị form. Ngày hiệu lực để trống vì phiên bản mới phải bắt đầu sau. */
export const toPayPolicyFormValues = (policy: DriverPayPolicyView): DriverPayPolicyFormValues => ({
  policyCode: policy.policyCode,
  name: policy.name,
  isDefaultScope: policy.driverId === null,
  driverId: policy.driverId,
  payMethod: policy.payMethod,
  perKmRate: perKmRate(policy),
  perLoadRate: policy.perLoadRate,
  hourlyRate: policy.hourlyRate,
  dailyRate: policy.dailyRate,
  flatRate: policy.flatRate,
  revenuePercentageInput: ratioToPercent(policy.revenuePercentage),
  mileageBasis: policy.mileageBasis,
  revenueBasis: policy.revenueBasis,
  detentionRate: policy.detentionRate,
  detentionFreeMinutes: policy.detentionFreeMinutes,
  detentionBlockMinutes: policy.detentionBlockMinutes,
  layoverRate: policy.layoverRate,
  stopPayRate: policy.stopPayRate,
  currency: policy.currency,
});

/**
 * Giá trị form → payload backend. `previous` là phiên bản trước: đơn giá quãng đường chưa bị
 * đổi thì gửi lại đúng số đang lưu, tránh lệch dần vì làm tròn hai chiều.
 */
export const toPayPolicyRequest = (
  values: DriverPayPolicyFormValues,
  previous?: DriverPayPolicyView | null,
): DriverPayPolicyRequest => {
  const { payMethod, perKmRate: rate } = values;
  const isPerDistance = payMethod === "PER_MILE";
  const isRevenueShare = payMethod === "PERCENT_REVENUE";
  const isRateUnchanged = previous !== null && previous !== undefined && perKmRate(previous) === rate;

  return {
    policyCode: values.policyCode.trim(),
    name: values.name.trim(),
    driverId: values.isDefaultScope ? null : values.driverId || null,
    payMethod,
    perMileRate:
      !isPerDistance || rate === null || rate === undefined
        ? null
        : isRateUnchanged ? previous.perMileRate : perKmToPerMile(rate),
    perLoadRate: values.perLoadRate ?? null,
    hourlyRate: values.hourlyRate ?? null,
    dailyRate: values.dailyRate ?? null,
    flatRate: values.flatRate ?? null,
    revenuePercentage: isRevenueShare ? percentToRatio(values.revenuePercentageInput) : null,
    mileageBasis: isPerDistance ? values.mileageBasis ?? null : null,
    revenueBasis: isRevenueShare ? values.revenueBasis ?? null : null,
    detentionRate: values.detentionRate ?? null,
    detentionFreeMinutes: values.detentionFreeMinutes ?? null,
    detentionBlockMinutes: values.detentionBlockMinutes ?? null,
    layoverRate: values.layoverRate ?? null,
    stopPayRate: values.stopPayRate ?? null,
    currency: values.currency,
    effectiveFrom: values.effectiveFrom ?? "",
    effectiveTo: values.effectiveTo || null,
  };
};

/** Chính sách đang áp dụng cho một tài xế: chính sách riêng, không có thì chính sách chung của công ty. */
export const payPolicyInEffect = (
  policies: readonly DriverPayPolicyView[],
  driverId: string,
  today: string,
): DriverPayPolicyView | undefined => {
  const current = policies.filter(
    ({ active, effectiveFrom, effectiveTo }) => active && effectiveFrom <= today && (!effectiveTo || effectiveTo >= today),
  );
  return current.find((policy) => policy.driverId === driverId) ?? current.find((policy) => policy.driverId === null);
};
