import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { LoadCreatedModal } from "@/components/loads/form/LoadCreatedModal";
import { ShippingConfirmationDocument } from "@/components/loads/ShippingConfirmationDocument";
import type { Load } from "@/types/loads/load.types";

const can = vi.hoisted(() => ({ billing: false }));
vi.mock("@refinedev/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@refinedev/core")>()),
  useCan: () => ({ data: { can: can.billing } }),
}));

const load = {
  id: "load-1",
  number: 1042,
  name: "Lô điện tử",
  customerId: "c-1",
  customerName: "Công ty An Phát",
  originAddressLine1: "25 Nguyễn Văn Linh",
  originAddressCity: "Hồ Chí Minh",
  originAddressCountry: "Việt Nam",
  destinationAddressLine1: "100 Bạch Đằng",
  destinationAddressCity: "Hà Nội",
  destinationAddressCountry: "Việt Nam",
  requestedPickupDate: "2026-12-20T01:00:00Z",
  requestedDeliveryDate: "2026-12-22T01:00:00Z",
  weightLbs: 2204.62,
  volumeCuft: 35.31,
  distance: 1069.069,
  deliveryCostAmount: 21381380,
  deliveryCostCurrency: "VND",
  status: "draft",
  type: "STANDARD",
  isHazmat: false,
};

function Location() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}

const renderModal = (onClose = vi.fn()) =>
  render(
    <MemoryRouter initialEntries={["/loads/create"]}>
      <Routes>
        <Route path="*" element={<><LoadCreatedModal load={load} onClose={onClose} /><Location /></>} />
      </Routes>
    </MemoryRouter>,
  );

describe("LoadCreatedModal", () => {
  it("summarises the created Load in VND and kg", () => {
    renderModal();
    expect(screen.getByText("Tạo đơn hàng thành công")).toBeInTheDocument();
    expect(screen.getByText("#1042")).toBeInTheDocument();
    expect(screen.getByText("Công ty An Phát")).toBeInTheDocument();
    expect(screen.getByText("1.000 kg")).toBeInTheDocument();
    expect(screen.getByText(/21\.381\.380/)).toBeInTheDocument();
  });

  it("opens the shipping confirmation page", () => {
    const onClose = vi.fn();
    renderModal(onClose);
    fireEvent.click(screen.getByTestId("load-created-print"));
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByTestId("location")).toHaveTextContent("/loads/load-1/shipping-confirmation");
  });

  it("offers invoicing only to users with billing permission", () => {
    can.billing = false;
    const { unmount } = renderModal();
    expect(screen.queryByTestId("load-created-invoice")).not.toBeInTheDocument();
    unmount();
    can.billing = true;
    renderModal();
    expect(screen.getByTestId("load-created-invoice")).toBeInTheDocument();
  });

  it("does not render without a created Load", () => {
    render(
      <MemoryRouter>
        <LoadCreatedModal load={null} onClose={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.queryByText("Tạo đơn hàng thành công")).not.toBeInTheDocument();
  });
});

describe("ShippingConfirmationDocument", () => {
  it("prints real Load and customer data and says it is not an e-invoice", () => {
    render(
      <ShippingConfirmationDocument
        load={load as unknown as Load}
        customer={{ name: "Công ty An Phát", taxId: "0312345678", phone: "0901234567" }}
        carrierName="Vận tải Bắc Nam"
        printedAt={new Date("2026-12-19T03:00:00Z")}
      />,
    );
    expect(screen.getByText("PHIẾU XÁC NHẬN VẬN CHUYỂN")).toBeInTheDocument();
    expect(screen.getByText("Đây không phải hóa đơn điện tử.")).toBeInTheDocument();
    expect(screen.getByText("PXN-1042")).toBeInTheDocument();
    expect(screen.getByText("MST: 0312345678")).toBeInTheDocument();
    expect(screen.getByText("Vận tải Bắc Nam")).toBeInTheDocument();
    expect(screen.getAllByText("1.000 kg").length).toBe(2);
    expect(screen.getAllByText("1 m³").length).toBe(2);
    expect(screen.getByText("Cự ly: 1.720,5 km")).toBeInTheDocument();
    expect(screen.getAllByText(/21\.381\.380/).length).toBeGreaterThan(0);
    expect(screen.getByText("Bên gửi")).toBeInTheDocument();
    expect(screen.getByText("Bên nhận")).toBeInTheDocument();
  });
});
