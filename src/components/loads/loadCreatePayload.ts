/**
 * Ghép payload POST /api/loads từ giá trị form:
 * 1. Đổi km/kg/m³ của form về dặm/lbs/ft³ mà backend lưu (loadUnits).
 * 2. Gắn nguồn gốc giá `pricing`: theo báo giá máy chủ (kèm resultHash để backend kiểm lại)
 *    hoặc nhập tay (kèm lý do, backend kiểm quyền và ghi audit).
 * 3. Lọc theo whitelist CreateLoadRequest (buildResourceMutation).
 */
import dayjs from "dayjs";

import { buildResourceMutation } from "@/components/resources/resourceMutation";
import type { LoadQuote } from "@/types/loads/loadQuote.types";
import { toLoadApiUnits } from "@/utils/loadUnits";

export type LoadPricingProvenance =
  | { source: "QUOTE"; quoteResultHash: string; quoteInputHash: string; pricingDate: string }
  | { source: "MANUAL"; reason: string; pricingDate?: string };

const pickupBusinessDate = (value: unknown): string | undefined => {
  if (!value) return undefined;
  const parsed = dayjs(value as string);
  return parsed.isValid() ? parsed.format("YYYY-MM-DD") : undefined;
};

export function resolveLoadPricing(values: Record<string, unknown>): LoadPricingProvenance | undefined {
  const reason = typeof values.priceOverrideReason === "string" ? values.priceOverrideReason.trim() : "";
  const pricingDate = pickupBusinessDate(values.requestedPickupDate);
  if (reason) return { source: "MANUAL", reason, ...(pricingDate ? { pricingDate } : {}) };
  const quote = values.pricingQuote as LoadQuote | undefined;
  if (quote?.resultHash && quote.inputHash) {
    // Backend tính lại báo giá đúng ngày áp giá đã dùng lúc hiển thị rồi so hash + số tiền.
    return { source: "QUOTE", quoteResultHash: quote.resultHash, quoteInputHash: quote.inputHash, pricingDate: quote.pricingDate };
  }
  return undefined;
}

export function buildLoadCreatePayload(values: Record<string, unknown>): Record<string, unknown> {
  const pricing = resolveLoadPricing(values);
  const apiValues = toLoadApiUnits(values);
  delete apiValues.pricingQuote;
  delete apiValues.priceOverrideReason;
  return buildResourceMutation("loads", pricing ? { ...apiValues, pricing } : apiValues);
}
