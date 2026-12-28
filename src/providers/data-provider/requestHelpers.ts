/** Kiểm tra quyền ghi, header, tín hiệu hủy và đọc phản hồi cho data provider. */
import type { BaseKey, BaseRecord, MetaQuery } from "@refinedev/core";
import { AxiosHeaders, type AxiosHeaderValue } from "axios";

import { ApiHttpError } from "@/lib/httpError";
import { isRecord } from "@/utils/http/envelope";
import { joinApiItemPath } from "@/utils/http/apiPath";
import { selectMutationFields } from "@/utils/http/mutationFields";
import type {
  ApiResourceDefinition,
  LatestRequestCoordinator,
  ResourceMutationContract,
} from "@/types/dataProvider.types";

/** Validates injected generic CRUD contracts without importing business features. */
export function guardResourceMutation(contract: ResourceMutationContract, values: unknown, update: boolean): Record<string, unknown> {
  if (typeof values !== "object" || values === null || Array.isArray(values)) throw new Error("INVALID_MUTATION_BODY");
  const input = Object.fromEntries(Object.entries(values));
  const fields = update ? contract.updateFields : contract.createFields;
  const required = update ? contract.requiredUpdate : contract.requiredCreate;
  const missing = required.filter((name) => input[name] === null || input[name] === undefined);
  if (missing.length || (update && contract.versioned && (typeof input.expectedVersion !== "number" || !Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 0))) {
    throw new ApiHttpError({ statusCode: 400, code: "VALIDATION_FAILED", message: "VALIDATION_FAILED", requestId: null,
      fieldErrors: Object.fromEntries(missing.map((name) => [name, ["Required"]])) });
  }
  return selectMutationFields(input, fields);
}

/** Cancels stale requests for the same key while preserving upstream cancellation. */
export const createLatestRequestCoordinator =
  (): LatestRequestCoordinator => {
    const controllers = new Map<string, AbortController>();

    const cancel = (key: string): void => {
      controllers.get(key)?.abort();
      controllers.delete(key);
    };

    return {
      begin(key, upstreamSignal) {
        cancel(key);

        const controller = new AbortController();
        controllers.set(key, controller);

        const forwardAbort = (): void => {
          controller.abort(upstreamSignal?.reason);
        };

        if (upstreamSignal?.aborted) {
          forwardAbort();
        } else {
          upstreamSignal?.addEventListener("abort", forwardAbort, {
            once: true,
          });
        }

        return {
          signal: controller.signal,
          release() {
            upstreamSignal?.removeEventListener("abort", forwardAbort);

            if (controllers.get(key) === controller) {
              controllers.delete(key);
            }
          },
        };
      },
      cancel,
      cancelAll() {
        for (const controller of controllers.values()) {
          controller.abort();
        }

        controllers.clear();
      },
    };
  };

export const readQuerySignal = (
  meta: MetaQuery | undefined,
): AbortSignal | undefined => meta?.queryContext?.signal;

export const createProtocolError = (
  code: string,
  cause?: unknown,
): ApiHttpError =>
  new ApiHttpError({
    statusCode: 500,
    code,
    message: code,
    requestId: null,
    cause,
  });

export const readRecord = <TData extends BaseRecord>(
  value: unknown,
): TData => {
  if (!isRecord(value)) {
    throw createProtocolError("INVALID_RECORD_RESPONSE");
  }

  const { id } = value;
  const hasValidId =
    (typeof id === "string" && id.trim().length > 0) ||
    (typeof id === "number" && Number.isFinite(id));
  if (!hasValidId) {
    throw createProtocolError("INVALID_RECORD_ID");
  }

  // Common transport validation can establish an object boundary; feature
  // schemas validate the concrete DTO fields before they reach forms/views.
  return value as TData;
};

export const readCustomData = <TData extends BaseRecord>(
  value: unknown,
): TData => {
  if (value === undefined || value === null) {
    throw createProtocolError("EMPTY_CUSTOM_RESPONSE");
  }

  // Refine v4 constrains custom results to BaseRecord even though several
  // existing action endpoints legitimately return scalar values.
  return value as TData;
};

export const buildItemPath = (
  definition: ApiResourceDefinition,
  id: BaseKey,
): string => joinApiItemPath(definition.collectionPath, id);

export const createRequestHeaders = (
  headers: object | undefined,
): AxiosHeaders | undefined => {
  if (!headers) {
    return undefined;
  }

  const result = new AxiosHeaders();
  const entries = Object.entries(headers) as [string, unknown][];

  for (const [name, value] of entries) {
    const isHeaderValue =
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      (Array.isArray(value) &&
        value.every((entry) => typeof entry === "string"));

    if (!isHeaderValue) {
      throw new Error(`INVALID_CUSTOM_HEADER:${name}`);
    }

    result.set(name, value as AxiosHeaderValue);
  }

  return result;
};

export const withSignal = (
  signal: AbortSignal | undefined,
): { signal?: AbortSignal } => (signal ? { signal } : {});
