/** Centralizes UI capabilities that differ from generic JSON CRUD. */

import { PAYMENT_COMMANDS_RUNTIME_VERIFIED } from "@/api/payments/paymentCommands";

export interface ResourceCapabilities {
  create: boolean;
  delete: boolean;
  edit: boolean;
}

const genericCrudCapabilities: ResourceCapabilities = {
  create: true,
  delete: true,
  edit: true,
};

/** Trip and truck edits: stale writes are refused with 409 VERSION_CONFLICT by the real backend. */
export const CORE_VERSIONED_WRITES_RUNTIME_VERIFIED = true;
/**
 * Load edits stay off: `PUT /api/loads/{id}` replaces the whole record, but `LoadView` does not
 * return `externalSourceProvider`, `externalSourceId` or `externalBrokerReference`, so any edit
 * erases them. Loads with a `requestedPickupBusinessDate` are also refused
 * (400 LOAD_PICKUP_DATE_PROVENANCE_REQUIRED) because the form resends the date without provenance.
 */
export const LOAD_EDIT_ROUND_TRIP_SAFE = false;

const capabilityOverrides: Readonly<Record<string, ResourceCapabilities>> = {
  loads: { create: true, delete: true, edit: LOAD_EDIT_ROUND_TRIP_SAFE },
  trips: { create: true, delete: true, edit: CORE_VERSIONED_WRITES_RUNTIME_VERIFIED },
  trucks: { create: true, delete: true, edit: CORE_VERSIONED_WRITES_RUNTIME_VERIFIED },
  payments: { create: PAYMENT_COMMANDS_RUNTIME_VERIFIED, delete: false, edit: PAYMENT_COMMANDS_RUNTIME_VERIFIED },
  invoices: { create: true, delete: false, edit: true },
  documents: { create: false, delete: true, edit: false },
  notifications: { create: false, delete: false, edit: false },
};

export const getResourceCapabilities = (
  resource: string,
): ResourceCapabilities =>
  capabilityOverrides[resource] ?? genericCrudCapabilities;
