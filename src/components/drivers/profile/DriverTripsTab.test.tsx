/**
 * Tab "Chuyến đi" của tài xế dùng quan hệ đã xác minh:
 * trucks.main_driver_id → GET /api/trips?truckId=...
 *
 * Việc tìm xe được tách thành `findTruckForDriver` (quét có giới hạn) vì
 * /api/trucks không có filter theo tài xế; test ở đây kiểm tra cách tab dùng
 * kết quả đó, không lặp lại logic quét.
 */

import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  hasTruck: true,
  calls: [] as Array<{
    resource: string;
    filters?: Array<{ field: string; operator: string; value: unknown }>;
    enabled?: boolean;
  }>,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: harness.hasTruck
      ? {
          id: "truck-1",
          number: "TRK-101",
          licensePlate: "51C-123.45",
          mainDriverId: "driver-1",
          secondaryDriverId: null,
          status: "available",
          type: "tractor",
          vehicleCapacity: 30000,
          isHazmatPlacarded: false,
        }
      : null,
    isLoading: false,
    isError: false,
    error: null,
  }),
}));

vi.mock("@/hooks/useCurrentTenant", () => ({
  useCurrentTenant: () => ({ tenant: { tenantKey: "demo" } }),
}));

vi.mock("@refinedev/core", () => ({
  useList: (args: {
    resource: string;
    filters?: Array<{ field: string; operator: string; value: unknown }>;
    queryOptions?: { enabled?: boolean };
  }) => {
    harness.calls.push({
      resource: args.resource,
      filters: args.filters,
      enabled: args.queryOptions?.enabled,
    });
    return {
      data: {
        data: [
          {
            id: "trip-1",
            number: 38,
            name: "Bắc Nam",
            status: "active",
            totalDistance: 120,
            dispatchedAt: "2026-11-14T08:00:00Z",
            completedAt: null,
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
    };
  },
}));

import { DriverTripsTab } from "@/components/drivers/profile/DriverTripsTab";

const renderTab = () =>
  render(
    <MemoryRouter>
      <DriverTripsTab driverId="driver-1" />
    </MemoryRouter>,
  );

describe("DriverTripsTab", () => {
  beforeEach(() => {
    harness.hasTruck = true;
    harness.calls = [];
  });

  it("lists the trips of the truck the driver is assigned to", () => {
    renderTab();

    expect(screen.getByText(/TRK-101/)).toBeInTheDocument();
    expect(screen.getByText("38")).toBeInTheDocument();
    expect(screen.getByText("Bắc Nam")).toBeInTheDocument();

    const tripsCall = harness.calls.find((call) => call.resource === "trips");
    expect(tripsCall?.filters).toEqual([
      { field: "truckId", operator: "eq", value: "truck-1" },
    ]);
  });

  it("explains that a driver without an assigned truck has no trips to show", () => {
    harness.hasTruck = false;
    renderTab();

    expect(
      screen.getByText(/chưa được gán xe chính hoặc xe phụ/i),
    ).toBeInTheDocument();
    const tripsCalls = harness.calls.filter((call) => call.resource === "trips");
    expect(tripsCalls.every((call) => call.enabled === false)).toBe(true);
  });
});
