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

/**
 * Load, trip and truck edits: the real backend refuses stale writes with 409 VERSION_CONFLICT.
 * `PUT` replaces the whole record, so a view must return every field its update request takes.
 */
export const CORE_VERSIONED_WRITES_RUNTIME_VERIFIED = true;

const capabilityOverrides: Readonly<Record<string, ResourceCapabilities>> = {
  loads: { create: true, delete: true, edit: CORE_VERSIONED_WRITES_RUNTIME_VERIFIED },
  trips: { create: true, delete: true, edit: CORE_VERSIONED_WRITES_RUNTIME_VERIFIED },
  trucks: { create: true, delete: true, edit: CORE_VERSIONED_WRITES_RUNTIME_VERIFIED },
  payments: { create: PAYMENT_COMMANDS_RUNTIME_VERIFIED, delete: false, edit: PAYMENT_COMMANDS_RUNTIME_VERIFIED },
  invoices: { create: true, delete: false, edit: true },
  documents: { create: false, delete: true, edit: false },
  notifications: { create: false, delete: false, edit: false },
  // Quyết toán chỉ đổi qua các lệnh riêng (tính, gửi duyệt, duyệt, khóa, điều chỉnh).
  settlements: { create: false, delete: false, edit: false },
};

export const getResourceCapabilities = (
  resource: string,
): ResourceCapabilities =>
  capabilityOverrides[resource] ?? genericCrudCapabilities;
