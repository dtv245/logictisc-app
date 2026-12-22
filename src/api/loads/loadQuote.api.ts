/**
 * Báo giá tạm tính cho Load chưa lưu. Giá do backend tính (RateRuleResolver + RatingEngine),
 * frontend không giữ bảng giá hay công thức nào.
 */
import { getLogisticsApiClient } from "@/lib/apiClient";
import type { LoadQuote, LoadQuoteRequest } from "@/types/loads/loadQuote.types";

export const LOAD_QUOTE_PATH = "/api/rating/quote";

export async function fetchLoadQuote(request: LoadQuoteRequest, signal?: AbortSignal): Promise<LoadQuote> {
  const response = await getLogisticsApiClient().instance.post<LoadQuote>(LOAD_QUOTE_PATH, request, {
    headers: { "Cache-Control": "no-store" },
    ...(signal ? { signal } : {}),
  });
  return response.data;
}
