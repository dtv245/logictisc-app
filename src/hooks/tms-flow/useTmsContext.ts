/** Đơn, xe, chuyến đang xem đọc từ URL, kèm hàm dựng địa chỉ sang màn vận hành khác. */

import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import type {
  TmsNavigationContext,
  TmsNavigationTarget,
} from "@/types/tms-flow/navigation.types";
import { buildTmsUrl } from "@/utils/tms-flow/navigation";

export interface UseTmsContextOptions {
  /** Route-path ids (trip show, shipment detail) override query params. */
  readonly shipmentId?: string | null;
  readonly tripId?: string | null;
}

export interface TmsContextValue extends TmsNavigationContext {
  readonly buildUrl: (
    target: TmsNavigationTarget,
    overrides?: Partial<TmsNavigationContext>,
  ) => string;
}

export const useTmsContext = (
  options: UseTmsContextOptions = {},
): TmsContextValue => {
  const [searchParams] = useSearchParams();

  const context = useMemo<TmsNavigationContext>(
    () => ({
      shipmentId:
        options.shipmentId !== undefined
          ? options.shipmentId
          : (searchParams.get("shipment") ?? searchParams.get("load")),
      truckId: searchParams.get("truck"),
      tripId:
        options.tripId !== undefined
          ? options.tripId
          : searchParams.get("trip"),
      decisionId: searchParams.get("decision"),
      pageSize: searchParams.get("pageSize"),
      current: searchParams.get("current"),
    }),
    [options.shipmentId, options.tripId, searchParams],
  );

  const buildUrl = useCallback(
    (
      target: TmsNavigationTarget,
      overrides: Partial<TmsNavigationContext> = {},
    ) => buildTmsUrl(target, { ...context, ...overrides }),
    [context],
  );

  return useMemo(
    () => ({
      ...context,
      buildUrl,
    }),
    [buildUrl, context],
  );
};
