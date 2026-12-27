import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ShippingConfirmationDocument } from "@/components/loads/ShippingConfirmationDocument";
import type { Load } from "@/types/loads/load.types";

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
