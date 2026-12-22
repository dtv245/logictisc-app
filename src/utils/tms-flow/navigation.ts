/**
 * Build cross-screen TMS URLs from one context.
 *
 * Contract:
 *   - `approvals` and `liveTracking` are tabs of `/tms/dispatch`
 *     (`?tab=approvals`, `?tab=tracking`); their old paths only redirect;
 *   - `shipment` = load id, `truck` = truck id, `trip` = trip id;
 *   - `decision`, `filter`, `q`, `pageSize`, `current` are carried through;
 *   - the legacy `load` param is read as an alias of `shipment`, never written;
 *   - no empty parameter is emitted;
 *   - a dispatch URL starts from the last dispatch search so filter/q survive a
 *     round trip through approvals/live tracking/trips.
 */

import { loadShowPath, routes } from "@/constants/routes";
import type {
  TmsNavigationContext,
  TmsNavigationTarget,
} from "@/types/tms-flow/navigation.types";

export const DISPATCH_SEARCH_STORAGE_KEY = "tms:dispatch:search";

const asString = (value: unknown): string => {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
};

const stripQuestionMark = (search: string): string =>
  search.startsWith("?") ? search.slice(1) : search;

const append = (
  params: URLSearchParams,
  key: string,
  value: unknown,
): void => {
  const text = asString(value);
  if (text) params.set(key, text);
  else params.delete(key);
};

const baseDispatchParams = (
  ctx: TmsNavigationContext,
): URLSearchParams => {
  const params = new URLSearchParams(
    stripQuestionMark(asString(ctx.baseDispatchSearch)),
  );
  // Only queue context (and the last selected shipment) is inherited.
  const legacyLoad = params.get("load");
  const allowed = new Set(["filter", "q", "shipment"]);
  [...params.keys()].forEach((key) => {
    if (!allowed.has(key)) params.delete(key);
  });
  // The old `load` alias is read-only: promote it once, then never write it.
  if (legacyLoad && !params.get("shipment")) params.set("shipment", legacyLoad);

  // null means "the caller has no opinion": keep the remembered queue context.
  // An explicit empty string clears the value.
  if (ctx.filter !== undefined && ctx.filter !== null) {
    append(params, "filter", ctx.filter);
  }
  if (ctx.q !== undefined && ctx.q !== null) {
    append(params, "q", ctx.q);
  }
  return params;
};

const withQuery = (path: string, params: URLSearchParams): string => {
  const query = params.toString();
  return query ? `${path}?${query}` : path;
};

export const buildTmsUrl = (
  target: TmsNavigationTarget,
  ctx: TmsNavigationContext = {},
): string => {
  const params = new URLSearchParams();

  switch (target) {
    case "dispatch": {
      const base = baseDispatchParams(ctx);
      if (ctx.shipmentId !== undefined) {
        append(base, "shipment", ctx.shipmentId);
      }
      return withQuery(routes.tmsFlow.dispatch, base);
    }

    case "approvals": {
      const base = baseDispatchParams(ctx);
      // Approvals reads `shipment` as the load to focus; do not inherit the
      // previously selected dispatch load unless the caller supplied one.
      append(base, "shipment", ctx.shipmentId);
      append(base, "decision", ctx.decisionId);
      base.set("tab", "approvals");
      return withQuery(routes.tmsFlow.dispatch, base);
    }

    case "liveTracking": {
      params.set("tab", "tracking");
      append(params, "truck", ctx.truckId);
      append(params, "shipment", ctx.shipmentId);
      if (ctx.vehicleFilter !== "all") append(params, "vehicleFilter", ctx.vehicleFilter);
      return withQuery(routes.tmsFlow.dispatch, params);
    }

    case "trips": {
      append(params, "trip", ctx.tripId);
      append(params, "truck", ctx.truckId);
      append(params, "shipment", ctx.shipmentId);
      append(params, "pageSize", ctx.pageSize);
      append(params, "current", ctx.current);
      return withQuery(routes.resources.trips.list, params);
    }

    case "tripShow": {
      const tripId = asString(ctx.tripId);
      if (!tripId) return buildTmsUrl("trips", ctx);
      append(params, "truck", ctx.truckId);
      append(params, "shipment", ctx.shipmentId);
      return withQuery(
        routes.resources.trips.show.replace(":id", encodeURIComponent(tripId)),
        params,
      );
    }

    case "shipmentDetail": {
      // Màn chi tiết duy nhất của Load là hồ sơ Load, mở ở tab Điều phối.
      const shipmentId = asString(ctx.shipmentId);
      if (!shipmentId) return buildTmsUrl("dispatch", ctx);
      return loadShowPath(shipmentId, "dispatch");
    }

    default: {
      const exhaustive: never = target;
      return exhaustive;
    }
  }
};

const storage = (): Storage | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const saveDispatchSearch = (search: string): void => {
  try {
    storage()?.setItem(
      DISPATCH_SEARCH_STORAGE_KEY,
      stripQuestionMark(search),
    );
  } catch {
    // Session storage can be disabled; navigation still works without it.
  }
};

export const readDispatchSearch = (): string => {
  try {
    return storage()?.getItem(DISPATCH_SEARCH_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
};
