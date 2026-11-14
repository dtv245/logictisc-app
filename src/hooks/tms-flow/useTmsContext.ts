/**
 * Read the current TMS navigation context from the URL and expose a builder for
 * cross-screen links.
 *
 * The URL is the single source of truth for the selected load/truck/trip. The
 * only non-URL state is the last `/tms/dispatch` search string, kept in
 * sessionStorage so "back to dispatch" restores filter/q after a detour.
 *
 * This hook never writes the URL itself, so it cannot cause a render loop. The
 * dispatch page persists its search once per location change.
 */

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import type {
  TmsNavigationContext,
  TmsNavigationTarget,
} from "@/types/tms-flow/navigation.types";
import {
  buildTmsUrl,
  readDispatchSearch,
} from "@/utils/tms-flow/navigation";

export interface UseTmsContextOptions {
  /** Route-path ids (trip show, shipment detail) override query params. */
  readonly shipmentId?: string | null;
  readonly tripId?: string | null;
}

export interface TmsContextValue extends TmsNavigationContext {
  readonly lastDispatchSearch: string;
  readonly buildUrl: (
    target: TmsNavigationTarget,
    overrides?: Partial<TmsNavigationContext>,
  ) => string;
}

export const useTmsContext = (
  options: UseTmsContextOptions = {},
): TmsContextValue => {
  const [searchParams] = useSearchParams();
  // Read once per mount: the dispatch page writes the storage entry and any
  // other screen mounts afterwards sees it.
  const [lastDispatchSearch] = useState(() => readDispatchSearch());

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
      filter: searchParams.get("filter"),
      q: searchParams.get("q"),
      pageSize: searchParams.get("pageSize"),
      current: searchParams.get("current"),
      baseDispatchSearch: lastDispatchSearch,
    }),
    [lastDispatchSearch, options.shipmentId, options.tripId, searchParams],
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
      lastDispatchSearch,
      buildUrl,
    }),
    [buildUrl, context, lastDispatchSearch],
  );
};
