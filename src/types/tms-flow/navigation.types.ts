/**
 * Navigation vocabulary for the TMS workspace.
 *
 * Selection is addressed only by stable ids; display labels never travel in the
 * URL. `shipmentId` is the load id (the legacy `load` param is read as an alias
 * but never written), `truckId` is the truck id, `tripId` is the trip id.
 */

export type TmsNavigationTarget =
  | "dispatch"
  | "liveTracking"
  | "trips"
  | "tripShow"
  | "shipmentDetail";

export interface TmsNavigationContext {
  readonly shipmentId?: string | null;
  readonly truckId?: string | null;
  readonly tripId?: string | null;
  readonly decisionId?: string | null;
  /** Bộ lọc đội xe của Bản đồ xe (`all|moving|risk|available`); `all` không ghi lên URL. */
  readonly vehicleFilter?: string | null;
  readonly pageSize?: number | string | null;
  readonly current?: number | string | null;
}
