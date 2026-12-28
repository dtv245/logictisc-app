/**
 * Adapts the Logistics API transport to the Refine v4 `DataProvider`.
 *
 * Resource paths and query whitelists are injected explicitly so the generic
 * provider cannot invent endpoints or send unsupported sort/filter fields.
 */

import type {
  BaseRecord,
  CreateParams,
  CustomParams,
  DataProvider,
  DeleteOneParams,
  GetListParams,
  GetManyParams,
  GetOneParams,
  UpdateParams,
} from "@refinedev/core";
import type { AxiosRequestConfig } from "axios";

import { ApiHttpError } from "@/lib/httpError";
import { readMetaPagedResponse, readPagedResponse } from "@/utils/http/envelope";
import { assertRelativeApiPath } from "@/utils/http/apiPath";
import {
  serializeCustomQuery,
  serializeListQuery,
} from "@/utils/http/querySerializer";
import type {
  ApiResourceDefinition,
  CreateDataProviderOptions,
} from "@/types/dataProvider.types";
import {
  buildItemPath,
  createLatestRequestCoordinator,
  createProtocolError,
  createRequestHeaders,
  guardResourceMutation,
  readCustomData,
  readQuerySignal,
  readRecord,
  withSignal,
} from "@/providers/data-provider/requestHelpers";
export type { ApiResourceDefinition, CreateDataProviderOptions, ResourceUpdateMethod } from "@/types/dataProvider.types";

export const createLogisticsDataProvider = ({
  apiClient,
  resources,
}: CreateDataProviderOptions): DataProvider => {
  const latestLists = createLatestRequestCoordinator();

  const getDefinition = (
    resource: string,
  ): ApiResourceDefinition => {
    const definition = resources[resource];
    if (!definition) {
      throw new Error(`RESOURCE_NOT_CONFIGURED:${resource}`);
    }

    assertRelativeApiPath(definition.collectionPath);
    return definition;
  };

  const requestRecord = async <TData extends BaseRecord>(
    config: AxiosRequestConfig,
  ): Promise<TData> => {
    const response = await apiClient.instance.request<unknown>(config);
    return readRecord<TData>(response.data);
  };

  const getOne = async <TData extends BaseRecord = BaseRecord>({
    resource,
    id,
    meta,
  }: GetOneParams): Promise<{ data: TData }> => {
    const definition = getDefinition(resource);
    const data = await requestRecord<TData>({
      method: "get",
      url: buildItemPath(definition, id),
      ...withSignal(readQuerySignal(meta)),
    });

    return { data };
  };

  const provider: DataProvider = {
    async getList<TData extends BaseRecord = BaseRecord>({
      resource,
      pagination,
      filters,
      sort,
      sorters,
      meta,
    }: GetListParams) {
      const definition = getDefinition(resource);
      const query = serializeListQuery({
        ...(pagination ? { pagination } : {}),
        ...(filters ? { filters } : {}),
        ...(sorters ?? sort
          ? { sorters: sorters ?? sort }
          : {}),
        allowedFilterFields:
          definition.allowedFilterFields,
        allowedSortFields:
          definition.allowedSortFields,
      });
      const requestKey = `list:${resource}:${JSON.stringify(
        Object.entries(query).sort(([left], [right]) =>
          left.localeCompare(right),
        ),
      )}`;
      const coordinatedRequest = latestLists.begin(
        requestKey,
        readQuerySignal(meta),
      );

      try {
        const response = await apiClient.instance.get<unknown>(
          definition.collectionPath,
          {
            params: query,
            signal: coordinatedRequest.signal,
            ...(definition.hasPageInMeta ? { logistics: { responseMode: "raw" as const } } : {}),
          },
        );
        const page = definition.hasPageInMeta
          ? readMetaPagedResponse<TData>(response.data)
          : readPagedResponse<TData>(response.data);

        if (!page) {
          throw createProtocolError("INVALID_PAGED_RESPONSE");
        }

        return {
          data: page.items.map((item) => readRecord<TData>(item)),
          total: page.totalItems,
        };
      } finally {
        coordinatedRequest.release();
      }
    },

    getOne,

    async getMany<TData extends BaseRecord = BaseRecord>({
      resource,
      ids,
      meta,
    }: GetManyParams) {
      const responses = await Promise.all(
        ids.map((id) =>
          getOne<TData>({
            resource,
            id,
            ...(meta ? { meta } : {}),
          }),
        ),
      );

      return {
        data: responses.map((response) => response.data),
      };
    },

    async create<
      TData extends BaseRecord = BaseRecord,
      TVariables = object,
    >({
      resource,
      variables,
      meta,
    }: CreateParams<TVariables>) {
      const definition = getDefinition(resource);
      if (definition.allowGenericMutation === false) throw new Error("COMMAND_RESOURCE_REQUIRES_FEATURE_ADAPTER");
      const data = await requestRecord<TData>({
        method: "post",
        url: definition.collectionPath,
        data: definition.mutationContract ? guardResourceMutation(definition.mutationContract, variables, false) : variables,
        ...withSignal(readQuerySignal(meta)),
      });

      return { data };
    },

    async update<
      TData extends BaseRecord = BaseRecord,
      TVariables = object,
    >({
      resource,
      id,
      variables,
      meta,
    }: UpdateParams<TVariables>) {
      const definition = getDefinition(resource);
      if (definition.allowGenericMutation === false) throw new Error("COMMAND_RESOURCE_REQUIRES_FEATURE_ADAPTER");
      if (definition.canMutateRecord) {
        const current = await apiClient.instance.get<unknown>(buildItemPath(definition, id));
        if (!definition.canMutateRecord(current.data)) throw new ApiHttpError({ statusCode: 409, code: "INVOICE_IMMUTABLE_HISTORY", message: "INVOICE_IMMUTABLE_HISTORY", requestId: null });
      }
      const data = await requestRecord<TData>({
        method: definition.updateMethod ?? "put",
        url: buildItemPath(definition, id),
        data: definition.mutationContract ? guardResourceMutation(definition.mutationContract, variables, true) : variables,
        ...withSignal(readQuerySignal(meta)),
      });

      return { data };
    },

    async deleteOne<
      TData extends BaseRecord = BaseRecord,
      TVariables = object,
    >({
      resource,
      id,
      variables,
      meta,
    }: DeleteOneParams<TVariables>) {
      const definition = getDefinition(resource);
      if (definition.allowGenericMutation === false) throw new Error("COMMAND_RESOURCE_REQUIRES_FEATURE_ADAPTER");
      const response = await apiClient.instance.delete<unknown>(
        buildItemPath(definition, id),
        {
          ...(variables === undefined ? {} : { data: variables }),
          ...withSignal(readQuerySignal(meta)),
        },
      );

      if (response.data === null || response.data === undefined) {
        const fallback: BaseRecord = { id };
        return {
          // Refine requires delete mutations to return the deleted record even
          // when the Spring endpoint intentionally returns `data: null`.
          data: fallback as TData,
        };
      }

      return { data: readRecord<TData>(response.data) };
    },

    async custom<
      TData extends BaseRecord = BaseRecord,
      TQuery = unknown,
      TPayload = unknown,
    >({
      url,
      method,
      filters = [],
      sort = [],
      sorters = [],
      payload,
      query,
      headers,
      meta,
    }: CustomParams<TQuery, TPayload>) {
      if (
        filters.length > 0 ||
        sort.length > 0 ||
        sorters.length > 0
      ) {
        throw new Error(
          "CUSTOM_FILTERS_AND_SORTERS_REQUIRE_FEATURE_ADAPTER",
        );
      }

      if (meta?.responseMode !== undefined && meta.responseMode !== "raw" && meta.responseMode !== "envelope") throw new Error("INVALID_RESPONSE_MODE");
      const requestHeaders = createRequestHeaders(headers);
      const requestData =
        method === "get" ||
        method === "head" ||
        method === "options"
          ? undefined
          : payload;

      const response = await apiClient.instance.request<unknown>({
        url: assertRelativeApiPath(url),
        method,
        ...(requestData === undefined ? {} : { data: requestData }),
        params: serializeCustomQuery(query),
        // RAW is an endpoint opt-in; generic CRUD continues to require envelopes.
        ...(meta?.responseMode === "raw"
          ? { logistics: { responseMode: "raw" as const } }
          : {}),
        ...(requestHeaders ? { headers: requestHeaders } : {}),
        ...withSignal(readQuerySignal(meta)),
      });

      return { data: readCustomData<TData>(response.data) };
    },

    getApiUrl: apiClient.getApiUrl,
  };

  return provider;
};
