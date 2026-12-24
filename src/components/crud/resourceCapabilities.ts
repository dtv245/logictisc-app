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
 * Sửa xe, đơn và chuyến có kiểm phiên bản. Đã thử PUT thật trên backend ngày 24/12/2026:
 * lưu đúng, phiên bản cũ bị từ chối 409, thiếu phiên bản bị từ chối 400.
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
};

export const getResourceCapabilities = (
  resource: string,
): ResourceCapabilities =>
  capabilityOverrides[resource] ?? genericCrudCapabilities;
