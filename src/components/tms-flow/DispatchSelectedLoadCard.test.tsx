import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TmsShipmentView } from "@/types/tms-flow/tmsFlow.types";
import { DispatchSelectedLoadCard } from "@/components/tms-flow/DispatchSelectedLoadCard";

const sampleLoad: TmsShipmentView = {
  id: "load-1102",
  number: 1102,
  name: "Công ty Cổ phần Sữa Việt · Cà Mau – An Giang",
  customerName: "Công ty Cổ phần Sữa Việt",
  rawStatus: "in_transit",
  status: "in_transit",
  risk: "delayed",
  riskReasons: [{ code: "DELIVERY_OVERDUE", dueAt: null, message: "Quá hạn giao hàng chưa hoàn tất" }],
  originCity: "Cà Mau",
  destinationCity: "An Giang",
  originAddress: "123 Cà Mau",
  destinationAddress: "456 An Giang",
  requestedPickupDate: "2026-11-13T12:00:00Z",
  requestedDeliveryDate: "2026-11-13T19:00:00Z",
  assignedTruckId: "truck-12",
  assignedTruckNumber: "TRK-012",
  distance: 113.1, // ~182 km
  deliveryCostAmount: 3500000,
  deliveryCostCurrency: "VND",
  isHazmat: false,
  raw: {} as never,
};

describe("DispatchSelectedLoadCard", () => {
  it("renders load code, customer, visual route, and distance in km", () => {
    render(
      <DispatchSelectedLoadCard
        selectedLoad={sampleLoad}
        selectedTruck={{
          id: "truck-12",
          number: "TRK-012",
          status: "in_use",
          type: "BOX_TRUCK",
          licensePlate: "69C-123.45",
          mainDriverName: "Phạm Minh Quang",
        } as never}
      />,
    );

    // 1. Mã lô cỡ lớn
    expect(screen.getByText("#1102")).toBeInTheDocument();

    // 2. Tên khách hàng (chỉ hiển thị 1 lần)
    expect(screen.getByText("Công ty Cổ phần Sữa Việt")).toBeInTheDocument();

    // 3. Tuyến đường trực quan
    expect(screen.getByText("Cà Mau")).toBeInTheDocument();
    expect(screen.getByText("An Giang")).toBeInTheDocument();

    // 4. Quãng đường bằng km (113.1 dặm ~ 182 km), KHÔNG có chữ "mi"
    expect(screen.getByText(/182 km|182,0 km|182,1 km/)).toBeInTheDocument();
    expect(screen.queryByText(/113,1 mi/)).not.toBeInTheDocument();

    // 5. Nguồn lực xe và tài xế
    expect(screen.getByText("TRK-012")).toBeInTheDocument();
    expect(screen.getByText("Phạm Minh Quang")).toBeInTheDocument();
    // Avatar tài xế chữ cái đầu
    expect(screen.getByText("Q")).toBeInTheDocument();
  });

  it("renders risk alert banner with data-testid when load has risk", () => {
    render(<DispatchSelectedLoadCard selectedLoad={sampleLoad} />);

    const riskBanner = screen.getByTestId("selected-load-risk-reasons");
    expect(riskBanner).toBeInTheDocument();
    expect(riskBanner).toHaveTextContent("Quá hạn giao hàng chưa hoàn tất");
  });

  it("hides risk alert banner when load has no risk", () => {
    const noRiskLoad: TmsShipmentView = {
      ...sampleLoad,
      risk: "none",
      riskReasons: [],
    };
    render(<DispatchSelectedLoadCard selectedLoad={noRiskLoad} />);

    expect(screen.queryByTestId("selected-load-risk-reasons")).not.toBeInTheDocument();
  });

  it("triggers onOpenShipment when 'Mở lô hàng' button is clicked", () => {
    const onOpen = vi.fn();
    render(<DispatchSelectedLoadCard onOpenShipment={onOpen} selectedLoad={sampleLoad} />);

    const openBtn = screen.getByRole("button", { name: /Mở lô hàng/i });
    fireEvent.click(openBtn);

    expect(onOpen).toHaveBeenCalledWith("load-1102");
  });

  it("toggles collapse state when clicking the toggle button", () => {
    render(<DispatchSelectedLoadCard selectedLoad={sampleLoad} />);

    expect(screen.getByText("Cà Mau")).toBeInTheDocument();

    const toggleBtn = screen.getByLabelText("Thu gọn chi tiết lô hàng");
    fireEvent.click(toggleBtn);

    // Khi thu gọn, body ẩn nhưng mã lô vẫn hiện
    expect(screen.getByText("#1102")).toBeInTheDocument();
    expect(screen.queryByText("Lấy hàng yêu cầu")).not.toBeInTheDocument();

    // Bấm lại để mở rộng
    const expandBtn = screen.getByLabelText("Mở rộng chi tiết lô hàng");
    fireEvent.click(expandBtn);
    expect(screen.getByText("Lấy hàng yêu cầu")).toBeInTheDocument();
  });

  it("handles missing vehicle and driver gracefully with 'Chưa gán'", () => {
    const unassignedLoad: TmsShipmentView = {
      ...sampleLoad,
      assignedTruckId: undefined,
      assignedTruckNumber: undefined,
    };
    render(<DispatchSelectedLoadCard selectedLoad={unassignedLoad} selectedTruck={null} />);

    expect(screen.getAllByText("Chưa gán").length).toBeGreaterThanOrEqual(1);
  });
});
