/**
 * Báo giá tạm tính khi nhập Load.
 *
 * - Chỉ gọi khi đủ khách hàng, ngày lấy hàng, tiền tệ và hai tọa độ khác nhau.
 * - Debounce đầu vào để gõ địa chỉ/tọa độ không bắn request liên tục.
 * - Đầu vào đổi → báo giá cũ bị đánh dấu "stale" ngay lập tức (không bao giờ hiện
 *   giá cũ như giá hiện hành), rồi tính lại sau debounce.
 * - Báo giá quá QUOTE_TTL_MS được đánh dấu "expired"; người dùng bấm "Tính lại".
 */
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { fetchLoadQuote } from "@/api/loads/loadQuote.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import { useDebouncedSearch } from "@/hooks/ui/useDebouncedSearch";
import { normalizeHttpError, type ApiHttpError } from "@/lib/httpError";
import type { LoadQuote, LoadQuoteRequest } from "@/types/loads/loadQuote.types";
import { coordinatesDiffer, isUsableCoordinate } from "@/utils/geo/routeEstimate";

export const QUOTE_DEBOUNCE_MS = 700;
export const QUOTE_TTL_MS = 15 * 60 * 1000;

export type LoadQuoteMissingInput = "customer" | "pickupDate" | "route";
export type LoadQuoteStatus = "incomplete" | "pending" | "ready" | "stale" | "expired" | "error";

export interface LoadQuoteInput {
  customerId?: unknown;
  pickupDate?: string | null;
  currency: string;
  service?: unknown;
  origin: { latitude: number; longitude: number } | null;
  destination: { latitude: number; longitude: number } | null;
}

export interface UseLoadQuoteResult {
  status: LoadQuoteStatus;
  quote: LoadQuote | null;
  /** Báo giá gần nhất của một bộ đầu vào KHÁC — chỉ để hiển thị mờ khi đang tính lại. */
  previousQuote: LoadQuote | null;
  missing: LoadQuoteMissingInput[];
  error: ApiHttpError | null;
  retry: () => void;
}

export function buildLoadQuoteRequest(input: LoadQuoteInput): {
  request: LoadQuoteRequest | null;
  missing: LoadQuoteMissingInput[];
} {
  const missing: LoadQuoteMissingInput[] = [];
  const customerId = typeof input.customerId === "string" && input.customerId.trim() ? input.customerId : null;
  if (!customerId) missing.push("customer");
  if (!input.pickupDate) missing.push("pickupDate");
  const hasRoute =
    isUsableCoordinate(input.origin) &&
    isUsableCoordinate(input.destination) &&
    coordinatesDiffer(input.origin, input.destination);
  if (!hasRoute) missing.push("route");
  if (missing.length > 0 || !customerId || !input.pickupDate || !input.origin || !input.destination) {
    return { request: null, missing };
  }
  const service = typeof input.service === "string" && input.service.trim() ? input.service.trim() : undefined;
  return {
    missing,
    request: {
      customerId,
      pickupDate: input.pickupDate,
      currency: input.currency,
      ...(service ? { service } : {}),
      originLatitude: input.origin.latitude,
      originLongitude: input.origin.longitude,
      destinationLatitude: input.destination.latitude,
      destinationLongitude: input.destination.longitude,
    },
  };
}

const isClientError = (error: unknown) => {
  const status = normalizeHttpError(error).statusCode;
  return status >= 400 && status < 500;
};

export function useLoadQuote(input: LoadQuoteInput): UseLoadQuoteResult {
  const { tenant } = useCurrentTenant();
  const { request, missing } = buildLoadQuoteRequest(input);
  const rawKey = request ? JSON.stringify(request) : "";
  const debouncedKey = useDebouncedSearch(rawKey, QUOTE_DEBOUNCE_MS);
  const settled = rawKey !== "" && rawKey === debouncedKey;

  const query = useQuery<LoadQuote, unknown>({
    queryKey: ["load-quote", tenant?.tenantKey, debouncedKey],
    queryFn: ({ signal }) => fetchLoadQuote(JSON.parse(debouncedKey) as LoadQuoteRequest, signal),
    enabled: debouncedKey !== "",
    staleTime: QUOTE_TTL_MS,
    keepPreviousData: true,
    retry: (count, error) => !isClientError(error) && count < 1,
  });

  // Re-render định kỳ để nhãn "hết hạn" xuất hiện kể cả khi người dùng không thao tác.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const dataIsCurrent = settled && !query.isPreviousData && query.data !== undefined;
  const quote = dataIsCurrent ? (query.data ?? null) : null;
  const previousQuote = !dataIsCurrent && query.data ? query.data : null;
  const error = settled && query.isError ? normalizeHttpError(query.error) : null;

  let status: LoadQuoteStatus;
  if (!request) status = "incomplete";
  else if (error) status = "error";
  else if (quote && now - query.dataUpdatedAt > QUOTE_TTL_MS) status = "expired";
  else if (quote && !query.isFetching) status = "ready";
  else if (previousQuote) status = "stale";
  else status = "pending";

  return {
    status,
    quote: status === "ready" || status === "expired" ? quote : null,
    previousQuote: status === "stale" ? previousQuote : null,
    missing,
    error,
    retry: () => {
      setNow(Date.now());
      void query.refetch();
    },
  };
}
