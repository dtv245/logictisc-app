import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TripDetailHeader } from "@/components/trips/show/TripDetailHeader";
import { TripOverviewPanel } from "@/components/trips/show/TripOverviewPanel";
import type { Trip } from "@/types/trips/trip.types";

const trip: Trip = {
  id: "trip-1",
  number: 38,
  version: 3,
  name: "Tuyến Bắc Nam",
  status: "active",
  truckId: "truck-101",
  truckNumber: "TRK-101",
  totalDistance: 120,
  dispatchedAt: "2026-11-14T08:00:00Z",
  completedAt: null,
  cancelledAt: null,
};

describe("Trip detail header & overview layout", () => {
  it("renders header with km distance, clickable breadcrumb and hides locked edit button", () => {
    const onNavigate = vi.fn();
    render(<TripDetailHeader trip={trip} canEdit={true} onNavigate={onNavigate} />);

    expect(screen.getByTestId("trip-detail-header")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Tuyến Bắc Nam #38" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Đang vận chuyển")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Xe phụ trách: TRK-101"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Tổng quãng đường:.*km/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Quay lại" }),
    ).toBeInTheDocument();

    // CORE_VERSIONED_WRITES_RUNTIME_VERIFIED = false -> nút Sửa không được hiển thị (tránh 404).
    expect(screen.queryByRole("button", { name: /Chỉnh sửa|Edit/i })).not.toBeInTheDocument();

    // Breadcrumb bấm được về danh sách chuyến.
    fireEvent.click(screen.getByRole("button", { name: /Chuyến đi|Chuyến xe|Trips/i }));
    expect(onNavigate).toHaveBeenCalledWith("/trips");
  });

  it("falls back honestly when the trip has no truck assigned", () => {
    render(<TripDetailHeader trip={{ ...trip, truckId: null, truckNumber: null }} />);

    expect(
      screen.getAllByText("Chưa gán xe").length,
    ).toBeGreaterThan(0);
  });

  it("renders two-column overview in km with merged UUID and version fields", () => {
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
    expect(screen.getByTestId("trip-hero-card")).toHaveTextContent(/km/i);
    expect(screen.getByTestId("trip-info-card")).toHaveTextContent("trip-1");
    expect(screen.getByTestId("trip-info-card")).toHaveTextContent("v3");
    expect(screen.getByRole("button", { name: /Sao chép mã ID|Copy ID/i })).toBeInTheDocument();
  });
});
