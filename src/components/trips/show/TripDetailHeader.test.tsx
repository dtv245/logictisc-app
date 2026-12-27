import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { TripDetailHeader, type TripDetailHeaderProps } from "@/components/trips/show/TripDetailHeader";
import { TripFiguresCard } from "@/components/trips/show/TripFiguresCard";
import type { Trip } from "@/types/trips/trip.types";
import type { TripStopExecution } from "@/types/trips/trips.types";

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
const stops = [
  { id: "s1", order: 1, type: "PICKUP", status: "PENDING", addressCity: "Dĩ An" },
  { id: "s2", order: 2, type: "DELIVERY", status: "PENDING", addressCity: "Cần Thơ" },
] as TripStopExecution[];

const renderHeader = (props: Partial<TripDetailHeaderProps> = {}) => {
  const onNavigate = vi.fn();
  render(
    <MemoryRouter>
      <TripDetailHeader
        canEdit
        loadCount={2}
        onNavigate={onNavigate}
        onRefresh={vi.fn()}
        stops={stops}
        trip={trip}
        {...props}
      />
    </MemoryRouter>,
  );
  return onNavigate;
};

describe("đầu trang và số liệu của chi tiết chuyến", () => {
  it("có số chuyến, trạng thái, tuyến, số đơn, số km, đường về danh sách và nút sửa", () => {
    const onNavigate = renderHeader();

    expect(screen.getByRole("heading", { name: "Chuyến 38" })).toBeInTheDocument();
    // ACTIVE là đã phát lệnh; đang chạy là IN_PROGRESS.
    expect(screen.getByText("Đã phát lệnh")).toBeInTheDocument();
    expect(screen.getByText("Dĩ An đến Cần Thơ, 2 đơn, 193,1 km")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chuyến xe" })).toHaveAttribute("href", "/trips");

    fireEvent.click(screen.getByRole("button", { name: "Quay lại" }));
    expect(onNavigate).toHaveBeenCalledWith("/trips");
    fireEvent.click(screen.getByRole("button", { name: /Sửa/ }));
    expect(onNavigate).toHaveBeenCalledWith("/trips/edit/trip-1");
  });

  it("không sửa được thì không có nút sửa; chưa có điểm dừng thì hiện tên chuyến", () => {
    renderHeader({ canEdit: false, loadCount: 0, stops: [] });
    expect(screen.queryByRole("button", { name: /Sửa/ })).not.toBeInTheDocument();
    expect(screen.getByText("Tuyến Bắc Nam, 193,1 km")).toBeInTheDocument();
  });

  it("số liệu chưa có thì để gạch, không ước tính thay", () => {
    render(<TripFiguresCard detail={{ etas: [], loads: [], stops, truck: undefined }} trip={trip} />);
    const card = screen.getByTestId("trip-figures");
    expect(card).toHaveTextContent("Km kế hoạch193,1 km");
    expect(card).toHaveTextContent("Km thực tế—");
    expect(card).toHaveTextContent("Hàng—");
  });
});
