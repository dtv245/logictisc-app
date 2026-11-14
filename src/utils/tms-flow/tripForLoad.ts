/**
 * Selection rule for the load → trip link.
 *
 * The backend returns every trip that has a stop referencing the load. A load
 * can legitimately appear on several trips (e.g. re-planned), so the UI picks:
 *   1. the most recently dispatched trip that is still open (not completed or
 *      cancelled) — that is the trip the dispatcher is working on;
 *   2. otherwise the most recently dispatched trip, so history is still one
 *      click away;
 *   3. otherwise `null` (no link is shown).
 *
 * Dates are compared as ISO strings; a missing `dispatchedAt` sorts last.
 */

import type { Trip } from "@/types/trips/trip.types";

const CLOSED_STATUSES = new Set(["completed", "cancelled", "canceled"]);

const dispatchedTime = (trip: Trip): string =>
  trip.dispatchedAt ?? "";

export const selectTripForLoad = (trips: readonly Trip[]): Trip | null => {
  if (trips.length === 0) return null;

  const sorted = [...trips].sort((a, b) =>
    dispatchedTime(b).localeCompare(dispatchedTime(a)),
  );
  const open = sorted.find(
    (trip) => !CLOSED_STATUSES.has((trip.status ?? "").toLowerCase()),
  );
  return open ?? sorted[0];
};
