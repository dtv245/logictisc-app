/**
 * JWT role names and Refine resource names known to the access matrix.
 * Only roles the backend SecurityConfig grants are listed; any other role in a
 * token (e.g. the old SUPERADMIN/OWNER/MANAGER) is dropped by normalizeJwtRoles.
 */

export const JWT_ROLES = [
  "DISPATCHER",
  "DRIVER",
  "ADMIN",
  "ACCOUNTANT",
  "PAYROLL",
  "PAYROLL_MANAGER",
] as const;

export const ACCESS_RESOURCES = [
  "roles",
  "employees",
  "customers",
  "invoices",
  "payments",
  "loads",
  "trips",
  "documents",
  "drivers",
  "trucks",
  "terminals",
  "inspections",
  "messages",
  "messaging",
  "conversations",
  "notifications",
  "settlements",
  "payroll",
  "shipment-costs",
  "profitability",
  "accessorials",
  "driver-pay-policies",
  "payslips",
  "rates",
  "optimization",
  "fleet-reports",
  "ai-dispatch",
  "reports",
  "settings",
] as const;
