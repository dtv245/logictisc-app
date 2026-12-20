/** Whitelists full PUT request DTOs and keeps concurrency tied to the form's read snapshot. */
import type { ResourceMutationContract } from "@/types/dataProvider.types";
import { resourceMutationContracts } from "@/types/handoff.generated";
import { ApiHttpError } from "@/lib/httpError";
import { selectMutationFields } from "@/utils/mutationFields";

/**
 * Các field bổ sung sau khi catalog handoff đã bị đóng băng (additive, optional).
 * Catalog generated không được sửa tay; danh sách này chỉ mở rộng allowlist
 * để field mới của backend đi qua được cả buildResourceMutation lẫn dataProvider.
 */
const MUTATION_FIELD_EXTENSIONS: Record<
  string,
  { createFields: readonly string[]; updateFields: readonly string[] }
> = {
  loads: {
    // `pricing`: nguồn gốc giá khi tạo Load (báo giá máy chủ / nhập tay có lý do) — chỉ khi tạo.
    createFields: ["weightLbs", "volumeCuft", "pricing"],
    updateFields: ["weightLbs", "volumeCuft"],
  },
  terminals: {
    createFields: ["latitude", "longitude", "workingHoursOpen", "workingHoursClose"],
    updateFields: ["latitude", "longitude", "workingHoursOpen", "workingHoursClose"],
  },
  customers: {
    createFields: ["paymentTermsDays", "defaultCurrency", "code", "contactName", "contactPhone"],
    updateFields: ["paymentTermsDays", "defaultCurrency", "code", "contactName", "contactPhone"],
  },
};

export function extendResourceMutationContract(
  resource: string,
  contract: ResourceMutationContract,
): ResourceMutationContract {
  const extension = MUTATION_FIELD_EXTENSIONS[resource];
  if (!extension) return contract;
  return {
    ...contract,
    createFields: [...contract.createFields, ...extension.createFields],
    updateFields: [...contract.updateFields, ...extension.updateFields],
  };
}

export function buildResourceMutation(
  resource: string,
  values: Record<string, unknown>,
  snapshot?: Record<string, unknown>,
): Record<string, unknown> {
  const contract = Object.entries(resourceMutationContracts).find(([name]) => name === resource)?.[1];
  if (!contract) return values;
  const input = snapshot ? { ...snapshot, ...values } : values;
  const baseFields: readonly string[] = snapshot ? contract.updateFields : contract.createFields;
  const extension = MUTATION_FIELD_EXTENSIONS[resource];
  const fields = extension
    ? [...baseFields, ...(snapshot ? extension.updateFields : extension.createFields)]
    : baseFields;
  const payload = selectMutationFields(input, fields, true);
  if (snapshot && contract.versioned) {
    if (typeof snapshot.version !== "number" || !Number.isSafeInteger(snapshot.version) || snapshot.version < 0) {
      throw new ApiHttpError({ statusCode: 409, code: "CONTRACT_VERSION_UNAVAILABLE", message: "CONTRACT_VERSION_UNAVAILABLE", requestId: null });
    }
    payload.expectedVersion = snapshot.version;
  }
  return payload;
}
