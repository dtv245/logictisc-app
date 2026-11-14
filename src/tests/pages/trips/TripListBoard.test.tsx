/**
 * Bảng điều phối chuyến: danh sách bên trái, bản đồ + thanh đường đi bên dưới.
 * MapShell/Mapbox được mock để test luồng chọn chuyến, gọi stops và phân trang.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TripStopExecution } from "@/types/trips/trips.types";

const harness = vi.hoisted(() => ({
  noCoordinates: false,
  samePoints: false,
  fetchedTripError: false,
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
  useOne: () => ({
    data: undefined,
    isLoading: false,
    isError: harness.fetchedTripError,
  }),
  useCustom: (args: { url: string }) => {
    harness.lastStopsUrl = args.url;
    const second = args.url.includes("/trips/t2/");
    const coords = harness.noCoordinates
      ? { lat: null, lng: null }
      : harness.samePoints
        ? { lat: 10.7, lng: 106.7 }
        : second
          ? { lat: 16, lng: 108 }
          : { lat: 10.7, lng: 106.7 };
    const stops: TripStopExecution[] = [
      {
        id: "s1",
        tripId: second ? "t2" : "t1",
        loadId: second ? "load-2" : "load-1",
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
        latitude: harness.noCoordinates
          ? null
          : harness.samePoints
            ? 10.7
            : second
              ? 20.8
              : 21,
        longitude: harness.noCoordinates
          ? null
          : harness.samePoints
            ? 106.7
            : second
              ? 106.6
              : 105.8,
      },
    ];
    return { data: { data: stops }, isLoading: false, isError: false };
  },
}));

vi.mock("@/hooks/useRouteEstimate", () => ({
  useRouteEstimate: () => ({
    estimate: {
      distanceMiles: 110,
      durationMinutes: 90,
      coordinates: [
        [106, 10],
        [107, 11],
      ],
    },
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/components/dashboard/NetworkRouteMap", () => ({
  NetworkRouteMap: (props: Record<string, unknown>) => {
    harness.mapProps = props;
    return <div data-testid="network-route-map" />;
  },
}));

vi.mock("@/components/trips/TripCreateModal", () => ({
  TripCreateModal: () => null,
}));

import { TripList } from "@/pages/trips/list";

const LocationProbe = () => {
  const location = useLocation();
  return <span data-testid="location">{location.pathname}</span>;
};

const renderPage = (entry = "/trips") =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <TripList />
      <LocationProbe />
    </MemoryRouter>,
  );

describe("TripList board", () => {
  beforeEach(() => {
    harness.noCoordinates = false;
    harness.samePoints = false;
    harness.fetchedTripError = false;
    harness.mapProps = null;
    vi.clearAllMocks();
  });

  it("renders the queue, map and route bar for the first trip", () => {
    harness.noCoordinates = false;
    renderPage();

    expect(screen.getByTestId("trips-board")).toBeInTheDocument();
    expect(screen.getByTestId("trip-queue-item-t1")).toBeInTheDocument();
    expect(screen.getByTestId("trip-queue-item-t2")).toBeInTheDocument();
    expect(screen.getByTestId("network-route-map")).toBeInTheDocument();
    expect(screen.getByTestId("trip-route-bar")).toHaveTextContent(
      "Hồ Chí Minh",
    );
    expect(screen.getByTestId("trip-route-bar")).toHaveTextContent("Hà Nội");
    expect(harness.lastStopsUrl).toContain("/api/trips/t1/stops");
    expect(harness.mapProps?.markers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "origin", label: "Hồ Chí Minh" }),
        expect.objectContaining({ kind: "destination", label: "Hà Nội" }),
      ]),
    );
    expect(harness.mapProps?.routes).toEqual([
      expect.objectContaining({
        coordinates: [
          [106, 10],
          [107, 11],
        ],
        isProposed: false,
      }),
    ]);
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

    expect(
      screen.getAllByText(/chưa có đủ tọa độ điểm dừng/i).length,
    ).toBeGreaterThan(0);
    // Bản đồ vẫn hiển thị (khung nền), chỉ không có marker/tuyến.
    expect(screen.getByTestId("network-route-map")).toBeInTheDocument();
    expect(harness.mapProps?.markers).toEqual([]);
    expect(harness.mapProps?.routes).toEqual([]);
  });

  it("shows no route when origin and destination share one coordinate", () => {
    harness.samePoints = true;
    renderPage();

    expect(harness.mapProps?.routes).toEqual([]);
    expect(screen.getAllByText(/trùng nhau/i).length).toBeGreaterThan(0);
  });

  it("shows an empty state for a trip outside the current page that cannot be loaded", () => {
    harness.fetchedTripError = true;
    renderPage("/trips?trip=missing-trip");

    expect(
      screen.getByText("Chuyến không tồn tại hoặc bạn không có quyền xem."),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Về điều phối").length).toBeGreaterThan(0);
  });

  it("links the first load of the selected trip to its detail page", () => {
    harness.noCoordinates = false;
    renderPage();

    fireEvent.click(screen.getByTestId("trips-open-load"));

    expect(screen.getByTestId("location")).toHaveTextContent(
      "/tms/shipments/load-1",
    );
  });

  it("paginates with the server total", () => {
    harness.noCoordinates = false;
    renderPage();

    fireEvent.click(screen.getByTitle("2"));

    expect(harness.setCurrent).toHaveBeenCalledWith(2);
  });
});
