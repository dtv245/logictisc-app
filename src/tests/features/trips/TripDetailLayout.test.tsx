/**
 * Màn chi tiết chuyến xe dùng cùng bộ khung thị giác với màn chi tiết đơn
 * hàng: header `shipment-header`, wrapper `shipment-detail-show-wrapper`,
 * tabs `shipment-tabs-modern` và bố cục hai cột `shipment-layout`.
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TripDetailHeader } from "@/features/trips/components/redesign/TripDetailHeader";
import { TripOverviewPanel } from "@/features/trips/components/redesign/TripOverviewPanel";
import type { Trip } from "@/types/trips/trip.types";

const trip: Trip = {
  id: "trip-1",
  number: 38,
  name: "Tuyến Bắc Nam",
  status: "active",
  truckNumber: "TRK-101",
  totalDistance: 120,
  dispatchedAt: "2026-11-14T08:00:00Z",
  completedAt: null,
  cancelledAt: null,
};

describe("Trip detail layout parity with the load detail", () => {
  it("renders the shipment-style header with real trip data", () => {
    render(<TripDetailHeader trip={trip} />);

    expect(screen.getByTestId("trip-detail-header")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Tuyến Bắc Nam #38" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Đang vận chuyển")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Xe phụ trách: TRK-101"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Tổng quãng đường:/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Quay lại" }),
    ).toBeInTheDocument();
  });

  it("falls back honestly when the trip has no truck assigned", () => {
    render(<TripDetailHeader trip={{ ...trip, truckNumber: null }} />);

    expect(
      screen.getAllByText("Chưa gán xe").length,
    ).toBeGreaterThan(0);
  });

  it("renders the two-column overview with only real trip fields", () => {
    render(<TripOverviewPanel trip={trip} />);

    expect(screen.getByTestId("trip-overview-panel")).toBeInTheDocument();
    expect(screen.getByTestId("trip-hero-card")).toBeInTheDocument();
    expect(screen.getByTestId("trip-info-card")).toBeInTheDocument();
    expect(screen.getByTestId("trip-milestones-card")).toBeInTheDocument();
    expect(screen.getByTestId("trip-mileage-summary")).toBeInTheDocument();

    expect(screen.getByText("Thông tin chuyến xe")).toBeInTheDocument();
    expect(screen.getByText("Mốc thời gian hành trình")).toBeInTheDocument();
    expect(screen.getByText("Tuyến Bắc Nam #38")).toBeInTheDocument();
    expect(screen.getAllByText(/TRK-101/).length).toBeGreaterThan(0);
  });
});
