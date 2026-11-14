/**
 * Bảng điều phối chuyến: danh sách bên trái, bản đồ + thanh đường đi bên dưới.
 * MapShell/Mapbox được mock để test luồng chọn chuyến, gọi stops và phân trang.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import type { TripStopExecution } from "@/types/trips/trips.types";

const harness = vi.hoisted(() => ({
  noCoordinates: false,
  lastStopsUrl: "",
  mapProps: null as Record<string, unknown> | null,
  setCurrent: vi.fn(),
  setPageSize: vi.fn(),
  setFilters: vi.fn(),
  refetch: vi.fn(),
  trips: [
    {
      id: "t1",
      number: 1,
      name: "Bắc Nam",
      status: "active",
      truckNumber: "TRK-1",
      totalDistance: 100,
    },
    {
      id: "t2",
      number: 2,
      name: "Miền Trung",
      status: "planned",
      truckNumber: "TRK-2",
      totalDistance: 200,
    },
  ],
}));

vi.mock("@/hooks/usePaginatedTable", () => ({
  usePaginatedTable: () => ({
    tableProps: { dataSource: harness.trips },
    tableQueryResult: {
      data: { total: 25 },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: harness.refetch,
    },
    current: 1,
    pageSize: 10,
    setCurrent: harness.setCurrent,
    setPageSize: harness.setPageSize,
    setFilters: harness.setFilters,
  }),
}));

vi.mock("@/hooks/useDebouncedSearch", () => ({
  useDebouncedSearch: (value: string) => value,
}));

vi.mock("@refinedev/core", () => ({
  useCustom: (args: { url: string }) => {
    harness.lastStopsUrl = args.url;
    const second = args.url.includes("/trips/t2/");
    const coords = harness.noCoordinates
      ? { lat: null, lng: null }
      : second
        ? { lat: 16, lng: 108 }
        : { lat: 10.7, lng: 106.7 };
    const stops: TripStopExecution[] = [
      {
        id: "s1",
        tripId: second ? "t2" : "t1",
        order: 1,
        type: "PICKUP",
        status: "PENDING",
        addressCity: second ? "Đà Nẵng" : "Hồ Chí Minh",
        latitude: coords.lat,
        longitude: coords.lng,
      },
      {
        id: "s2",
        tripId: second ? "t2" : "t1",
        order: 2,
        type: "DELIVERY",
        status: "PENDING",
        addressCity: second ? "Hải Phòng" : "Hà Nội",
        latitude: harness.noCoordinates ? null : second ? 20.8 : 21,
        longitude: harness.noCoordinates ? null : second ? 106.6 : 105.8,
      },
    ];
    return { data: { data: stops }, isLoading: false, isError: false };
  },
}));

vi.mock("@/hooks/tms-flow/useMapboxRoute", () => ({
  useMapboxRoute: () => ({
    estimate: { distanceMiles: 110, durationMinutes: 90, coordinates: [] },
    distanceMeters: 177000,
    durationSeconds: 5400,
    routeCoordinates: [
      [106, 10],
      [107, 11],
    ],
    isLoading: false,
    isError: false,
    isFallbackStraightLine: false,
  }),
}));

vi.mock("@/components/map/MapShell", () => ({
  MapShell: ({
    children,
    left,
    bottom,
    top,
    testId,
  }: {
    children: ReactNode;
    left: ReactNode;
    bottom: ReactNode;
    top: ReactNode;
    testId?: string;
  }) => (
    <div data-testid={testId}>
      {top}
      {left}
      {bottom}
      {children}
    </div>
  ),
}));

vi.mock("@/components/map/DispatchMapLayers", () => ({
  DispatchMapLayers: (props: Record<string, unknown>) => {
    harness.mapProps = props;
    return <div data-testid="dispatch-map-layers" />;
  },
}));

vi.mock("@/components/trips/TripCreateModal", () => ({
  TripCreateModal: () => null,
}));

import { TripList } from "@/pages/trips/list";

const renderPage = () =>
  render(
    <MemoryRouter>
      <TripList />
    </MemoryRouter>,
  );

describe("TripList board", () => {
  it("renders the queue, map and route bar for the first trip", () => {
    harness.noCoordinates = false;
    renderPage();

    expect(screen.getByTestId("trips-map-page")).toBeInTheDocument();
    expect(screen.getByTestId("trip-queue-item-t1")).toBeInTheDocument();
    expect(screen.getByTestId("trip-queue-item-t2")).toBeInTheDocument();
    expect(screen.getByTestId("dispatch-map-layers")).toBeInTheDocument();
    expect(screen.getByTestId("trip-route-bar")).toHaveTextContent(
      "Hồ Chí Minh",
    );
    expect(screen.getByTestId("trip-route-bar")).toHaveTextContent("Hà Nội");
    expect(harness.lastStopsUrl).toContain("/api/trips/t1/stops");
    expect(harness.mapProps?.load).toMatchObject({
      originCity: "Hồ Chí Minh",
      destinationCity: "Hà Nội",
    });
  });

  it("loads the selected trip's stops and updates the route bar", () => {
    harness.noCoordinates = false;
    renderPage();

    fireEvent.click(screen.getByTestId("trip-queue-item-t2"));

    expect(harness.lastStopsUrl).toContain("/api/trips/t2/stops");
    expect(screen.getByTestId("trip-route-bar")).toHaveTextContent("Đà Nẵng");
    expect(screen.getByTestId("trip-route-bar")).toHaveTextContent("Hải Phòng");
  });

  it("explains that a route cannot be drawn when stops have no coordinates", () => {
    harness.noCoordinates = true;
    renderPage();

    expect(screen.getByText(/chưa có đủ tọa độ điểm dừng/i)).toBeInTheDocument();
  });

  it("paginates with the server total", () => {
    harness.noCoordinates = false;
    renderPage();

    fireEvent.click(screen.getByTitle("2"));

    expect(harness.setCurrent).toHaveBeenCalledWith(2);
  });
});
