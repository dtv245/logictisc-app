# Load → trip lookup (TMS navigation)

## Endpoint

`GET /api/trips?loadId=<uuid>` — the existing trip collection endpoint with one
new **read-only** filter. No new route, no new payload shape.

| Parameter | Values | Notes |
| --- | --- | --- |
| `loadId` | UUID, optional | Returns only trips that have at least one `trip_stops` row referencing the load. Omit it to keep the previous behaviour (all trips). |
| `page`, `pageSize`, `orderBy`, `descending` | unchanged | `orderBy` only accepts the fields in `QuerySortPolicy` (`id`, `number`, `name`, `status`, `totalDistance` for trips); the frontend sorts by `dispatchedAt` client-side over the first page. |

The filter is a JPQL `EXISTS` subquery over `TripStop`:

```sql
AND EXISTS (SELECT 1 FROM TripStop s WHERE s.trip = t AND s.load.id = :loadId)
```

* **Tenant scope** — trips are read through the tenant-routed datasource
  (`TenantRoutingDataSource`) like every other trip query, so another tenant's
  load id simply yields an empty page. No extra `tenant_id` predicate is
  needed or added.
* **Permissions** — the endpoint keeps the current trip-collection permission;
  a user who cannot read trips gets the same 403 as before.
* **Behaviour** — unknown/unauthorized `loadId` → `200` with an empty `items`
  array, consistent with the other collection filters.

## Selection rule when a load appears on several trips

A load can be re-planned, so several trips may reference it. The frontend
picks, in order:

1. the most recently dispatched trip whose status is **not** `completed` or
   `cancelled`;
2. otherwise the most recently dispatched trip (history remains reachable);
3. otherwise no link is shown.

Implemented in `src/utils/tms-flow/tripForLoad.ts` (unit-tested).

## Frontend safety net

`src/hooks/tms-flow/useTripsForLoad.ts` calls the endpoint and then verifies the
chosen candidate by loading its stops and checking that one of them carries the
requested `loadId`. If verification fails (older backend that ignores the
unknown `loadId` parameter, missing permission, or a genuinely unrelated trip)
the UI shows **no** trip link. A wrong "Chuyến xe" target is worse than no
link.

## Backend change set

Branch `feat/api-find-trips-by-load` (commit `feat(api): find trips by load`):

* `TripRepository.search` — added `loadId` parameter and `EXISTS` predicate.
* `TripService.search` / `TripController#search` — pass the optional query param
  through.
* Tests: `RestApiStandardizationContractTest` verifies the parameter reaches the
  service; `LoadTripPersistenceBoundaryTest` guards the repository signature.
