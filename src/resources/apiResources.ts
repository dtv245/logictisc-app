/**
 * Declares only backend-supported generic CRUD resources for the unified
 * runtime.
 */

import type { IResourceItem } from "@refinedev/core";
import type { TFunction } from "i18next";

import { isLegacyDraftInvoice } from "@/utils/invoices/invoiceMutability";
import { getResourceCapabilities } from "@/components/crud/resourceCapabilities";
import { resourceMutationContracts } from "@/types/handoff.generated";
import type { ApiResourceDefinition } from "@/types/dataProvider.types";
import {
  appResourcePageRoutes,
  appResources,
  type ResourcePageRoute,
} from "@/resources/registry";

const driverMutationContract = {
  ...resourceMutationContracts.employees,
  createFields: resourceMutationContracts.employees.createFields.filter((field) => field !== "roleId"),
  updateFields: resourceMutationContracts.employees.updateFields.filter((field) => field !== "roleId"),
};

export const foundationApiResources = {
  customers: {
    mutationContract: resourceMutationContracts.customers,
    collectionPath: "/api/customers",
    allowedFilterFields: ["search", "status"],
    allowedSortFields: ["name", "email", "status"],
  },
  employees: {
    mutationContract: resourceMutationContracts.employees,
    collectionPath: "/api/employees",
    allowedFilterFields: ["search", "status", "roleId"],
    allowedSortFields: ["firstName", "lastName", "email", "status"],
  },
  trucks: {
    mutationContract: resourceMutationContracts.trucks,
    collectionPath: "/api/trucks",
    allowedFilterFields: ["search", "status", "type"],
    allowedSortFields: ["number", "type", "status", "licensePlate"],
  },
  loads: {
    mutationContract: resourceMutationContracts.loads,
    collectionPath: "/api/loads",
    allowedFilterFields: [
      "search",
      "status",
      "customerId",
      "truckId",
      "dispatcherId",
    ],
    allowedSortFields: ["number", "name", "status", "customerId"],
  },
  trips: {
    mutationContract: resourceMutationContracts.trips,
    collectionPath: "/api/trips",
    allowedFilterFields: ["search", "status", "truckId"],
    allowedSortFields: ["number", "name", "status", "totalDistance"],
  },
  invoices: {
    canMutateRecord: isLegacyDraftInvoice,
    mutationContract: resourceMutationContracts.invoices,
    collectionPath: "/api/invoices",
    allowedFilterFields: ["status", "type", "customerId"],
    allowedSortFields: ["number", "type", "status", "dueDate"],
  },
  payments: {
    allowGenericMutation: false,
    collectionPath: "/api/payments",
    allowedFilterFields: ["status", "invoiceId"],
    allowedSortFields: ["recordedAt", "status", "referenceNumber"],
  },
  documents: {
    collectionPath: "/api/documents",
    allowedFilterFields: ["type", "status", "loadId", "truckId", "employeeId"],
    allowedSortFields: ["fileName", "type", "status"],
  },
  notifications: {
    collectionPath: "/api/notifications",
    allowedFilterFields: [],
    allowedSortFields: [],
  },
  drivers: {
    mutationContract: driverMutationContract,
    collectionPath: "/api/drivers",
    allowedFilterFields: ["search", "status", "availability"],
    allowedSortFields: ["firstName", "lastName", "email", "status"],
  },
  roles: {
    mutationContract: resourceMutationContracts.roles,
    collectionPath: "/api/roles",
    allowedFilterFields: [],
    allowedSortFields: [],
  },
  terminals: {
    collectionPath: "/api/terminals",
    allowedFilterFields: ["search", "type", "countryCode"],
    allowedSortFields: ["name", "code", "type", "countryCode", "createdAt"],
  },
  settlements: {
    allowGenericMutation: false,
    collectionPath: "/api/driver-settlements",
    hasPageInMeta: true,
    allowedFilterFields: ["status", "payPeriodId", "driverId", "settlementType"],
    allowedSortFields: [],
  },
} as const satisfies Readonly<Record<string, ApiResourceDefinition>>;

// Đây là allowlist chung cho cả Refine navigation và router. Resource chỉ có
// UI nhưng backend chưa hỗ trợ sẽ không vô tình xuất hiện trong runtime mới.
const supportedNames = new Set([
  ...Object.keys(foundationApiResources),
]);
const readOnlyResourceNames = new Set(["documents", "notifications"]);

export const createFoundationResources = (
  translate: TFunction,
): IResourceItem[] =>
  appResources
    .filter((resource) => supportedNames.has(resource.name))
    .map((resource) => {
      const runtimeResource: IResourceItem = {
        ...resource,
        meta: {
          ...resource.meta,
          label: translate(`resources.${resource.name}`),
        },
      };

      // These endpoints are not generic JSON CRUD: documents require a
      // multipart upload adapter and notifications expose read/actions only.
      if (!getResourceCapabilities(resource.name).create) delete runtimeResource.create;
      if (!getResourceCapabilities(resource.name).edit) delete runtimeResource.edit;
      if (!getResourceCapabilities(resource.name).delete) runtimeResource.meta = { ...runtimeResource.meta, canDelete: false };
      if (readOnlyResourceNames.has(resource.name)) {
        delete runtimeResource.create;
        delete runtimeResource.edit;
      }
      if (resource.name === "notifications") {
        runtimeResource.meta = {
          ...runtimeResource.meta,
          canDelete: false,
        };
      }

      return runtimeResource;
    });

export const foundationResourcePageRoutes: ResourcePageRoute[] =
  // Lọc theo resource chứ không theo đoạn đầu của đường dẫn: `/driver-profiles/:driverId` thuộc `drivers`.
  appResourcePageRoutes.filter(({ action, resource }) =>
    supportedNames.has(resource) &&
    (action !== "create" || getResourceCapabilities(resource).create) &&
    (action !== "edit" || getResourceCapabilities(resource).edit) &&
    !(readOnlyResourceNames.has(resource) && (action === "create" || action === "edit")),
  );
