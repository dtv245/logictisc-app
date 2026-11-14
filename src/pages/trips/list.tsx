/**
 * Bảng điều phối chuyến xe.
 *
 * Cùng trải nghiệm với màn đơn hàng: danh sách bên trái, bản đồ tuyến ở giữa,
 * thanh thông tin đường đi ở dưới. Bản đồ dùng `NetworkRouteMap` (Leaflet +
 * OpenStreetMap) — cùng engine với màn chi tiết đơn hàng, không phụ thuộc
 * Mapbox token. Tuyến lấy từ OSRM qua `useRouteEstimate`; không có geometry
 * thì chỉ nối thẳng A–B và ghi rõ đó là đường tham khảo.
 */

import { Alert, Button, Input, Pagination, Skeleton, Spin, Typography } from "antd";
import { RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCustom } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { NetworkRouteMap } from "@/components/dashboard/NetworkRouteMap";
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
import type { ApiError } from "@/types/api.types";
import type {
  NetworkMapMarker,
  NetworkRouteLine,
} from "@/types/dashboard/network-map.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";

import "@/styles/tms-flow.scss";
import "./TripBoard.scss";

export const TripList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedSearch(searchInput);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
    pagination: { current: 1, pageSize: 10 },
  });

  // Apply the debounced query server-side. The ref prevents a mount render from
  // re-clearing filters on every render if Refine returns new setter identities.
  const appliedSearchRef = useRef<string | null>(null);
  useEffect(() => {
    const value = debouncedSearch.trim();
    if (appliedSearchRef.current === value) return;
    appliedSearchRef.current = value;
    setFilters(
      value ? [{ field: "search", operator: "contains", value }] : [],
      "replace",
    );
    setCurrent(1);
  }, [debouncedSearch, setCurrent, setFilters]);

  const trips = useMemo(
    () => (tableProps.dataSource ?? []) as Trip[],
    [tableProps.dataSource],
  );
  const total = tableQueryResult.data?.total ?? trips.length;
  const selectedTrip = useMemo(
    () =>
      trips.find((trip) => String(trip.id) === selectedId) ?? trips[0] ?? null,
    [selectedId, trips],
  );
  const selectedTripId = selectedTrip?.id ? String(selectedTrip.id) : "";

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
        <span className="tms-muted">
          {t("trips.board.total", {
            count: total,
            defaultValue: "{{count}} chuyến",
          })}
        </span>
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
            <p className="tms-empty" data-testid="trips-queue-empty">
              {t("trips.board.empty", {
                defaultValue: "Chưa có chuyến xe nào khớp bộ lọc.",
              })}
            </p>
          ) : (
            <div className="tms-queue" data-testid="trips-queue">
              {trips.map((trip) => (
                <TripQueueCard
                  key={trip.id}
                  onSelect={setSelectedId}
                  selected={selectedTrip?.id === trip.id}
                  trip={trip}
                />
              ))}
            </div>
          )}

          {listFetching && !listLoading ? <Spin size="small" /> : null}

          {total > 0 ? (
            <Pagination
              current={current}
              onChange={(page, nextPageSize) => {
                if (nextPageSize !== pageSize) {
                  setPageSize(nextPageSize);
                  setCurrent(1);
                  return;
                }
                setCurrent(page);
              }}
              pageSize={pageSize}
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
            {!routeSource ? (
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
