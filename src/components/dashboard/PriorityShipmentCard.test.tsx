import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PriorityShipmentCard } from "@/components/dashboard/PriorityShipmentCard";
import type { PriorityShipmentViewModel } from "@/types/dashboard/priority-shipment.types";

const shipment = (n: number): PriorityShipmentViewModel => ({
  id: `load-${n}`,
  reference: `LOAD-${n}`,
  origin: `Điểm đi ${n}`,
  destination: `Điểm đến ${n}`,
});

describe("PriorityShipmentCard data truth", () => {
  it("does not render the preview fixture shipment when live data is unavailable", () => {
    render(<PriorityShipmentCard />);

    expect(screen.getByRole("status")).toHaveTextContent("Nguồn dữ liệu hiện tại chưa cung cấp thông tin chuyến để hiển thị.");
    expect(screen.queryByText("LD-84920")).not.toBeInTheDocument();
    expect(screen.queryByText("Cảng Cát Lái")).not.toBeInTheDocument();
    expect(screen.queryByText(/AI PHÁT HIỆN CHUYẾN CÓ RỦI RO/)).not.toBeInTheDocument();
  });

  it("uses supplied shipment status and shows an AI banner only when supplied", () => {
    render(<PriorityShipmentCard shipments={[{
      id: "load-1",
      reference: "LOAD-1",
      origin: "Điểm đi",
      destination: "Điểm đến",
      status: { label: "Đang vận chuyển", tone: "neutral" },
      deliveryWindow: "10:00–11:00",
      eta: "10:45",
    }]} />);

    expect(screen.getByText("Đang vận chuyển")).toBeInTheDocument();
    expect(screen.queryByText(/AI PHÁT HIỆN CHUYẾN CÓ RỦI RO/)).not.toBeInTheDocument();
  });


  it("switches shipments with the arrows without leaving the dashboard", () => {
    const onSelectShipment = vi.fn();
    render(<PriorityShipmentCard locale="vi" onSelectShipment={onSelectShipment} shipments={[shipment(1), shipment(2)]} />);

    fireEvent.click(screen.getByRole("button", { name: "Chuyến tiếp theo" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Điểm đi 2 → Điểm đến 2");
    fireEvent.click(screen.getByRole("button", { name: "Chuyến trước" }));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Điểm đi 1 → Điểm đến 1");
    expect(onSelectShipment).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId("priority-shipment-detail"));
    expect(onSelectShipment).toHaveBeenCalledWith("load-1");
  });

  it("opens the detail of a single shipment, which has no switcher", () => {
    const onSelectShipment = vi.fn();
    render(<PriorityShipmentCard locale="vi" onSelectShipment={onSelectShipment} shipments={[shipment(1)]} />);

    expect(screen.queryByRole("button", { name: "Chuyến tiếp theo" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Xem chi tiết" }));
    expect(onSelectShipment).toHaveBeenCalledWith("load-1");
  });

  it("clamps the shown shipment when a refetch shortens the list", () => {
    const { rerender } = render(<PriorityShipmentCard locale="vi" shipments={[shipment(1), shipment(2), shipment(3), shipment(4)]} />);
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole("button", { name: "Chuyến tiếp theo" }));
    expect(screen.getByText("4 / 4 chuyến có nguy cơ")).toBeInTheDocument();

    rerender(<PriorityShipmentCard locale="vi" shipments={[shipment(1), shipment(2)]} />);
    expect(screen.getByText("2 / 2 chuyến có nguy cơ")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Điểm đi 2 → Điểm đến 2");
  });
});
