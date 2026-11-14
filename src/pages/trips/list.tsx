/**
 * Bảng điều phối chuyến xe.
 *
 * Cùng trải nghiệm với màn đơn hàng: danh sách bên trái, bản đồ tuyến ở giữa,
 * thanh thông tin đường đi ở dưới. Bản đồ dùng `NetworkRouteMap` (Leaflet +
 * OpenStreetMap) — cùng engine với màn chi tiết đơn hàng, không phụ thuộc
 * Mapbox token. Tuyến lấy từ OSRM qua `useRouteEstimate`; không có geometry
 * thì chỉ nối thẳng A–B và ghi rõ đó là đường tham khảo.
 *
 * URL là nguồn sự thật cho selection:
 *   `?trip=` chuyến đang xem, `?truck=` lọc board, `?pageSize=&current=` phân trang.
 * Refine không tự ghi URL ở đây (`syncWithLocation: false`) để ba param trên
 * không bị rewrite mất khi filter/pagination đổi.
 */

import {
  Alert,
  Button,
  Input,
  Pagination,
  Skeleton,
  Spin,
  Typography,
} from "antd";
import { RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCustom, useOne, type CrudFilter } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import { NetworkRouteMap } from "@/components/dashboard/NetworkRouteMap";
import { TmsContextBar } from "@/components/tms-flow/TmsContextBar";
import { TripCreateModal } from "@/components/trips/TripCreateModal";
import { routes } from "@/constants/routes";
import { TRIP_EXECUTION_ENDPOINTS } from "@/features/trips/api/tripExecution.api";
import { TripQueueCard } from "@/features/trips/components/TripQueueCard";
import {
  TripRouteBar,
  type TripRouteSummary,
} from "@/features/trips/components/TripRouteBar";
import { buildTripRouteSource } from "@/features/trips/utils/tripRoute";
import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import { useTmsContext } from "@/hooks/tms-flow/useTmsContext";
import type { ApiError } from "@/types/api.types";
import type {
  NetworkMapMarker,
  NetworkRouteLine,
} from "@/types/dashboard/network-map.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";
import { normalizePage, normalizePageSize } from "@/utils/querySerializer";

import "@/styles/tms-flow.scss";
import "./TripBoard.scss";

const DEFAULT_PAGE_SIZE = 10;

export const TripList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tms = useTmsContext();
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedSearch(searchInput);

  const pageFromUrl = normalizePage(
    Number(searchParams.get("current") ?? 1),
  );
  const pageSizeFromUrl = normalizePageSize(
    Number(searchParams.get("pageSize") ?? DEFAULT_PAGE_SIZE),
  );
  const truckParam = searchParams.get("truck");
  const tripParam = searchParams.get("trip");

  const writeContext = useCallback(
    (updates: Record<string, string | null>, replace = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      setSearchParams(next, { replace });
    },
    [searchParams, setSearchParams],
  );

  const {
    tableProps,
    tableQueryResult,
    current,
    pageSize,
    setCurrent,
    setPageSize,
    setFilters,
  } = usePaginatedTable<Trip, ApiError>({
    resource: "trips",
    pagination: { current: pageFromUrl, pageSize: pageSizeFromUrl },
    // Trip/truck selection lives in the same URL as pagination; Refine must not
    // overwrite the search string when filters or page change.
    syncWithLocation: false,
  });

  // Keep Refine's internal page in step with the URL (Back/forward navigation).
  useEffect(() => {
    if (current !== undefined && current !== pageFromUrl) {
      setCurrent(pageFromUrl);
    }
  }, [current, pageFromUrl, setCurrent]);

  useEffect(() => {
    if (pageSize !== undefined && pageSize !== pageSizeFromUrl) {
      setPageSize(pageSizeFromUrl);
    }
  }, [pageSize, pageSizeFromUrl, setPageSize]);

  // Server-side search + truck scope. The ref prevents the mount render from
  // re-applying the same filters after every setter identity change.
  const appliedFilterKeyRef = useRef<string | null>(null);
  const firstFilterRunRef = useRef(true);
  useEffect(() => {
    const search = debouncedSearch.trim();
    const key = `${search}|${truckParam ?? ""}`;
    if (appliedFilterKeyRef.current === key) return;
    appliedFilterKeyRef.current = key;

    const filters: CrudFilter[] = [];
    if (search) {
      filters.push({ field: "search", operator: "contains", value: search });
    }
    if (truckParam) {
      filters.push({ field: "truckId", operator: "eq", value: truckParam });
    }
    setFilters(filters, "replace");

    // The first run only applies the deep-linked filters. Every later change
    // restarts at page 1 so the user never lands on an empty page.
    if (firstFilterRunRef.current) {
      firstFilterRunRef.current = false;
      return;
    }
    setCurrent(1);
    if (pageFromUrl !== 1) writeContext({ current: "1" });
  }, [
    debouncedSearch,
    pageFromUrl,
    setCurrent,
    setFilters,
    truckParam,
    writeContext,
  ]);

  const trips = useMemo(
    () => (tableProps.dataSource ?? []) as Trip[],
    [tableProps.dataSource],
  );
  const total = tableQueryResult.data?.total ?? trips.length;
  const tripOnPage = useMemo(
    () => trips.find((trip) => String(trip.id) === tripParam),
    [tripParam, trips],
  );

  // A deep link may point to a trip outside the current page. Fetch it by id so
  // the map and route bar can still show it instead of silently selecting row 1.
  const {
    data: fetchedTripResponse,
    isLoading: fetchedTripLoading,
    isError: fetchedTripError,
  } = useOne<Trip, ApiError>({
    resource: "trips",
    id: tripParam ?? "",
    queryOptions: {
      enabled: Boolean(tripParam) && !tripOnPage,
      retry: false,
    },
  });
  const fetchedTrip = fetchedTripResponse?.data;

  const selectedTrip =
    tripOnPage ?? (tripParam ? (fetchedTrip ?? null) : (trips[0] ?? null));
  const selectedTripId = selectedTrip?.id ? String(selectedTrip.id) : "";
  const invalidTrip =
    Boolean(tripParam) &&
    !tripOnPage &&
    !fetchedTripLoading &&
    (fetchedTripError || !fetchedTrip);

  // No explicit trip in the URL: make the first visible trip explicit so refresh
  // and Back keep the same focus. This is a router write, not React state.
  useEffect(() => {
    if (tripParam || trips.length === 0) return;
    writeContext({ trip: String(trips[0].id) });
  }, [tripParam, trips, writeContext]);

  const selectTrip = useCallback(
    (id: string) => writeContext({ trip: id }),
    [writeContext],
  );

  const {
    data: stopsResponse,
    isLoading: stopsLoading,
    isError: stopsError,
  } = useCustom<TripStopExecution[], ApiError>({
    url: TRIP_EXECUTION_ENDPOINTS.stops(selectedTripId),
    method: "get",
    config: { query: { page: 1, pageSize: 100 } },
    queryOptions: { enabled: Boolean(selectedTripId) },
    errorNotification: false,
  });

  const stops = useMemo(
    () => (Array.isArray(stopsResponse?.data) ? stopsResponse.data : []),
    [stopsResponse],
  );
  const routeSource = useMemo(() => buildTripRouteSource(stops), [stops]);
  const firstLoadId =
    stops.find((stop) => stop.loadId)?.loadId ?? null;

  // Cùng nguồn tuyến với màn chi tiết đơn hàng (OSRM), không cần Mapbox token.
  const estimate = useRouteEstimate(
    routeSource?.origin ?? null,
    routeSource?.destination ?? null,
    { includeGeometry: true },
  );
  const routeCoordinates = estimate.estimate?.coordinates;
  const hasGeometry = Boolean(
    routeCoordinates && routeCoordinates.length >= 2,
  );

  const routeLines: NetworkRouteLine[] = useMemo(() => {
    if (!routeSource || routeSource.samePoint) return [];
    const coordinates: [number, number][] = hasGeometry
      ? [...(routeCoordinates as [number, number][])]
      : [
          [routeSource.origin.longitude, routeSource.origin.latitude],
          [routeSource.destination.longitude, routeSource.destination.latitude],
        ];
    return [
      {
        id: `trip-${selectedTripId}`,
        coordinates,
        isHighlighted: true,
        // Đường nối thẳng khi chưa có geometry phải khác kiểu với tuyến OSRM.
        isProposed: !hasGeometry,
      },
    ];
  }, [hasGeometry, routeCoordinates, routeSource, selectedTripId]);

  const markers: NetworkMapMarker[] = useMemo(
    () =>
      routeSource
        ? [
            {
              id: "origin",
              latitude: routeSource.origin.latitude,
              longitude: routeSource.origin.longitude,
              label: routeSource.origin.label,
              kind: "origin" as const,
            },
            {
              id: "destination",
              latitude: routeSource.destination.latitude,
              longitude: routeSource.destination.longitude,
              label: routeSource.destination.label,
              kind: "destination" as const,
            },
          ]
        : [],
    [routeSource],
  );

  const routeSummary: TripRouteSummary = {
    distanceMiles: estimate.estimate?.distanceMiles ?? null,
    durationMinutes: estimate.estimate?.durationMinutes ?? null,
    isLoading: estimate.isLoading,
    isError: estimate.isError,
    isReferenceLine:
      Boolean(routeSource) && !routeSource?.samePoint && !hasGeometry,
  };

  const listLoading = tableQueryResult.isLoading;
  const listFetching = tableQueryResult.isFetching;
  const listError = tableQueryResult.isError;

  const retry = () => void tableQueryResult.refetch();
  const openDetail = () => {
    if (!selectedTrip?.id) return;
    navigate(
      routes.resources.trips.show.replace(":id", String(selectedTrip.id)),
    );
  };
  const backToDispatch = () => navigate(tms.buildUrl("dispatch"));

  const mapPlaceholder = stopsLoading ? (
    <Spin />
  ) : (
    <Typography.Text type="secondary">
      {stopsError
        ? t("trips.board.stopsError", {
            defaultValue: "Không tải được điểm dừng của chuyến.",
          })
        : t("trips.board.noCoordinates", {
            defaultValue:
              "Chuyến này chưa có đủ tọa độ điểm dừng nên chưa vẽ được đường đi.",
          })}
    </Typography.Text>
  );

  const nav = (
    <TmsContextBar
      active="trips"
      buildUrl={tms.buildUrl}
      context={{
        ...tms,
        shipmentId: firstLoadId,
        truckId: selectedTrip?.truckId ?? truckParam ?? null,
        tripId: selectedTripId || null,
      }}
      testIdPrefix="trips-context"
      tripLabel={
        selectedTrip?.name ??
        (selectedTrip?.number != null ? `#${selectedTrip.number}` : null)
      }
      truckLabel={selectedTrip?.truckNumber ?? null}
    />
  );

  return (
    <div className="tms-page trip-board" data-testid="trips-board">
      <div className="trip-board__header">
        <TripCreateModal
          onCreated={() => void tableQueryResult.refetch()}
          trigger={(show) => (
            <Button onClick={show} type="primary">
              {t("trips.board.create", { defaultValue: "Tạo chuyến xe" })}
            </Button>
          )}
        />
        <div className="tms-row">
          {firstLoadId ? (
            <Button
              data-testid="trips-open-load"
              onClick={() =>
                navigate(
                  tms.buildUrl("shipmentDetail", {
                    shipmentId: firstLoadId,
                    truckId: selectedTrip?.truckId ?? truckParam ?? null,
                  }),
                )
              }
            >
              {t("trips.board.openLoad", { defaultValue: "Mở lô hàng" })}
            </Button>
          ) : null}
          <span className="tms-muted">
            {t("trips.board.total", {
              count: total,
              defaultValue: "{{count}} chuyến",
            })}
          </span>
          {nav}
        </div>
      </div>

      <div className="trip-board__grid">
        <aside
          aria-label={t("trips.board.queueTitle", {
            defaultValue: "Danh sách chuyến",
          })}
          className="trip-board__queue"
        >
          <Input
            allowClear
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={t("trips.board.searchPlaceholder", {
              defaultValue: "Tìm theo số chuyến hoặc tên chuyến…",
            })}
            prefix={<Search aria-hidden="true" size={14} />}
            value={searchInput}
          />

          {truckParam ? (
            <div className="tms-row" data-testid="trips-truck-filter">
              <Typography.Text type="secondary">
                {t("trips.board.filteredByTruck", {
                  defaultValue: "Đang lọc theo xe đã chọn.",
                })}
              </Typography.Text>
              <Button
                onClick={() => writeContext({ truck: null, trip: null })}
                size="small"
              >
                {t("trips.board.clearTruckFilter", {
                  defaultValue: "Bỏ lọc xe",
                })}
              </Button>
            </div>
          ) : null}

          {listError ? (
            <Alert
              action={
                <Button
                  icon={<RefreshCw aria-hidden="true" size={14} />}
                  onClick={retry}
                  size="small"
                >
                  {t("actions.retry", { defaultValue: "Thử lại" })}
                </Button>
              }
              description={tableQueryResult.error?.message}
              message={t("trips.board.loadError", {
                defaultValue: "Không tải được danh sách chuyến xe.",
              })}
              showIcon
              type="error"
            />
          ) : listLoading ? (
            <Skeleton active paragraph={{ rows: 6 }} />
          ) : trips.length === 0 ? (
            <div data-testid="trips-queue-empty">
              <p className="tms-empty">
                {truckParam
                  ? t("trips.board.emptyForTruck", {
                      defaultValue:
                        "Không có chuyến cho xe này, hoặc xe không tồn tại.",
                    })
                  : t("trips.board.empty", {
                      defaultValue: "Chưa có chuyến xe nào khớp bộ lọc.",
                    })}
              </p>
              <Button onClick={backToDispatch} size="small">
                {t("trips.board.backToDispatch", {
                  defaultValue: "Về điều phối",
                })}
              </Button>
            </div>
          ) : (
            <div className="tms-queue" data-testid="trips-queue">
              {trips.map((trip) => (
                <TripQueueCard
                  key={trip.id}
                  onSelect={selectTrip}
                  selected={selectedTrip?.id === trip.id}
                  trip={trip}
                />
              ))}
            </div>
          )}

          {listFetching && !listLoading ? <Spin size="small" /> : null}

          {total > 0 ? (
            <Pagination
              current={pageFromUrl}
              onChange={(page, nextPageSize) => {
                if (nextPageSize !== pageSizeFromUrl) {
                  writeContext({
                    pageSize: String(nextPageSize),
                    current: "1",
                  });
                  setPageSize(nextPageSize);
                  setCurrent(1);
                  return;
                }
                writeContext({ current: String(page) });
                setCurrent(page);
              }}
              pageSize={pageSizeFromUrl}
              pageSizeOptions={[10, 20, 50]}
              showSizeChanger
              size="small"
              total={total}
            />
          ) : null}
        </aside>

        <section className="trip-board__map-column">
          <div className="trip-board__map" data-testid="trip-board-map">
            <NetworkRouteMap markers={markers} routes={routeLines} vehicles={[]} />
            {invalidTrip ? (
              <div className="trip-board__map-notice" role="status">
                <Typography.Text type="secondary">
                  {t("trips.board.invalidTrip", {
                    defaultValue:
                      "Chuyến không tồn tại hoặc bạn không có quyền xem.",
                  })}
                </Typography.Text>
                <Button onClick={backToDispatch} size="small">
                  {t("trips.board.backToDispatch", {
                    defaultValue: "Về điều phối",
                  })}
                </Button>
              </div>
            ) : !routeSource ? (
              <div className="trip-board__map-notice" role="status">
                {mapPlaceholder}
              </div>
            ) : routeSource.samePoint ? (
              <div className="trip-board__map-notice" role="status">
                <Typography.Text type="secondary">
                  {t("trips.board.samePoint", {
                    defaultValue:
                      "Điểm đi và điểm đến trùng nhau nên chuyến này không có đường đi để vẽ.",
                  })}
                </Typography.Text>
              </div>
            ) : null}
          </div>

          <div className="trip-board__route-bar">
            <TripRouteBar
              onOpen={openDetail}
              route={routeSummary}
              source={routeSource}
              stopsError={stopsError}
              stopsLoading={stopsLoading}
              trip={selectedTrip}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
