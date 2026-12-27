/**
 * Địa chỉ giữa các màn vận hành, dựng từ một ngữ cảnh chung: `shipment` là đơn, `truck` là xe,
 * `trip` là chuyến, `decision` là đề xuất xếp xe. Không ghi tham số trống.
 */

import { loadShowPath, routes } from "@/constants/routes";
import type {
  TmsNavigationContext,
  TmsNavigationTarget,
} from "@/types/tms-flow/navigation.types";

const asString = (value: unknown): string => {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
};

const append = (
  params: URLSearchParams,
  key: string,
  value: unknown,
): void => {
  const text = asString(value);
  if (text) params.set(key, text);
  else params.delete(key);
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
      append(params, "shipment", ctx.shipmentId);
      append(params, "decision", ctx.decisionId);
      append(params, "from", ctx.from);
      return withQuery(routes.tmsFlow.dispatch, params);
    }

    case "liveTracking": {
      append(params, "truck", ctx.truckId);
      append(params, "shipment", ctx.shipmentId);
      if (ctx.vehicleFilter !== "all") append(params, "vehicleFilter", ctx.vehicleFilter);
      return withQuery(routes.tmsFlow.liveTracking, params);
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
