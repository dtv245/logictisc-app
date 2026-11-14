/**
 * Bảng điều phối chuyến xe.
 *
 * Cùng bố cục với màn điều phối đơn hàng: danh sách bên trái, bản đồ tuyến ở
 * giữa (MapShell + DispatchMapLayers), thanh thông tin đường đi ở dưới. Tuyến
 * được dựng từ tọa độ thật của các điểm dừng (`GET /api/trips/{id}/stops`);
 * chuyến thiếu tọa độ sẽ hiển thị lý do thay vì vẽ một tuyến giả.
 */

import { Alert, Button, Input, Pagination, Skeleton, Spin } from "antd";
import { RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCustom } from "@refinedev/core";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { DispatchMapLayers } from "@/components/map/DispatchMapLayers";
import { MapShell } from "@/components/map/MapShell";
import { TripCreateModal } from "@/components/trips/TripCreateModal";
import { routes } from "@/constants/routes";
import { TRIP_EXECUTION_ENDPOINTS } from "@/features/trips/api/tripExecution.api";
import { TripQueueCard } from "@/features/trips/components/TripQueueCard";
import { TripRouteBar } from "@/features/trips/components/TripRouteBar";
import { buildTripRouteSource } from "@/features/trips/utils/tripRoute";
import { useDebouncedSearch } from "@/hooks/useDebouncedSearch";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { useMapboxRoute } from "@/hooks/tms-flow/useMapboxRoute";
import type { ApiError } from "@/types/api.types";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";

import "@/styles/tms-flow.scss";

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
  const route = useMapboxRoute(
    routeSource?.origin ?? null,
    routeSource?.destination ?? null,
    { enabled: Boolean(routeSource) },
  );

  const listLoading = tableQueryResult.isLoading;
  const listFetching = tableQueryResult.isFetching;
  const listError = tableQueryResult.isError;

  const retry = () => void tableQueryResult.refetch();
  const openDetail = () => {
    if (!selectedTrip?.id) return;
    navigate(routes.resources.trips.show.replace(":id", String(selectedTrip.id)));
  };

  const mapFallback = routeSource ? (
    <div className="map-shell__fallback-route" data-testid="trips-map-text-route">
      <strong>
        ▲ A: {routeSource.origin.label} → ◆ B: {routeSource.destination.label}
      </strong>
      <p>
        {t("trips.board.stopCount", { defaultValue: "Số điểm dừng" })}:{" "}
        {routeSource.stopCount}
      </p>
    </div>
  ) : null;

  return (
    <div className="tms-page tms-map-page" data-testid="trips-map-page">
      <MapShell
        bottom={
          <TripRouteBar
            onOpen={openDetail}
            route={route}
            source={routeSource}
            stopsError={stopsError}
            stopsLoading={stopsLoading}
            trip={selectedTrip}
          />
        }
        bottomTitle={t("trips.board.selectedTrip", {
          defaultValue: "Chuyến đang chọn",
        })}
        fallbackContent={mapFallback}
        left={
          <div className="map-shell__flow-content">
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
          </div>
        }
        leftTitle={t("trips.board.queueTitle", {
          defaultValue: "Danh sách chuyến",
        })}
        testId="trips-map"
        top={
          <div className="tms-page__lead">
            <div className="tms-row">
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
          </div>
        }
      >
        <DispatchMapLayers
          distanceMeters={route.distanceMeters}
          durationSeconds={route.durationSeconds}
          isFallbackStraightLine={route.isFallbackStraightLine}
          isRouteError={route.isError}
          isRouteLoading={route.isLoading}
          load={routeSource?.load ?? null}
          routeCoordinates={route.routeCoordinates}
          vehicles={[]}
        />
      </MapShell>
    </div>
  );
};
