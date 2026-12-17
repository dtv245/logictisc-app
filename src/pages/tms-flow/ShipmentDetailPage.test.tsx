import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAiFeatures } from "@/hooks/ai/useAiFeatures";
import { useTmsLoad, useTmsTimeline } from "@/hooks/tms-flow/useTmsQueries";
import { useTmsWorkspace } from "@/hooks/tms-flow/useTmsWorkspace";
import { useTripsForLoad } from "@/hooks/tms-flow/useTripsForLoad";
import { useMapboxRoute } from "@/hooks/tms-flow/useMapboxRoute";
import { useRouteEstimate } from "@/hooks/useRouteEstimate";
import { ShipmentDetailPage } from "@/pages/tms-flow/ShipmentDetailPage";

vi.mock("@/hooks/ai/useAiFeatures", () => ({ useAiFeatures: vi.fn() }));
vi.mock("@/hooks/tms-flow/useTmsQueries", () => ({
  useTmsLoad: vi.fn(),
  useTmsTimeline: vi.fn(),
}));
vi.mock("@/hooks/tms-flow/useTmsWorkspace", () => ({ useTmsWorkspace: vi.fn() }));
vi.mock("@/hooks/tms-flow/useTripsForLoad", () => ({ useTripsForLoad: vi.fn() }));
vi.mock("@/hooks/tms-flow/useMapboxRoute", () => ({ useMapboxRoute: vi.fn() }));
vi.mock("@/hooks/useRouteEstimate", () => ({ useRouteEstimate: vi.fn() }));

describe("ShipmentDetailPage", () => {
  beforeEach(() => {
    vi.mocked(useAiFeatures).mockReturnValue({} as ReturnType<typeof useAiFeatures>);
    vi.mocked(useTmsLoad).mockReturnValue({
      data: undefined,
      error: null,
      isLoading: true,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTmsLoad>);
    vi.mocked(useTmsTimeline).mockReturnValue({} as ReturnType<typeof useTmsTimeline>);
    vi.mocked(useTmsWorkspace).mockReturnValue({
      approvals: [],
      trucks: { data: undefined },
    } as unknown as ReturnType<typeof useTmsWorkspace>);
    vi.mocked(useTripsForLoad).mockReturnValue({
      trip: null,
      isLoading: false,
      isError: false,
    });
    vi.mocked(useMapboxRoute).mockReturnValue({
      routeCoordinates: [],
      distanceMeters: null,
      durationSeconds: null,
      distanceMiles: null,
      isLoading: false,
      isError: false,
      isFallbackStraightLine: false,
      errorMessage: null,
    } as unknown as ReturnType<typeof useMapboxRoute>);
    vi.mocked(useRouteEstimate).mockReturnValue({
      estimate: null,
      isError: false,
      isLoading: false,
    } as ReturnType<typeof useRouteEstimate>);
  });

  it("does not query the API for a malformed shipment ID in the route", () => {
    render(
      <MemoryRouter initialEntries={["/tms/shipments/%3Canonymous%20code%3E"]}>
        <Routes>
          <Route element={<ShipmentDetailPage />} path="/tms/shipments/:shipmentId" />
        </Routes>
      </MemoryRouter>,
    );

    expect(useTmsLoad).toHaveBeenCalledWith(undefined);
    expect(useTmsTimeline).toHaveBeenCalledWith(undefined);
    expect(useTripsForLoad).toHaveBeenCalledWith(undefined);
    expect(screen.getByText(/Không có lô hàng khớp với/)).toBeInTheDocument();
    expect(screen.queryByText("Đang tải thông tin lô hàng…")).not.toBeInTheDocument();
  });

  it("renders redesigned shipment overview, stepper, route stops, and Vietnamese truck metadata", () => {
    const validId = "d8035d89-d2bb-5f64-833f-1aeef4848d9d";
    vi.mocked(useTmsLoad).mockReturnValue({
      data: {
        id: validId,
        number: 1001,
        name: "1001 · Thực phẩm Xanh Việt Hồ Chí Minh – Hà Nội",
        customerName: "Thực phẩm Xanh Việt",
        status: "delivered",
        rawStatus: "DELIVERED",
        risk: "none",
        isHazmat: false,
        distance: 994.2,
        deliveryCostAmount: 46600000,
        deliveryCostCurrency: "VND",
        originCity: "Hồ Chí Minh",
        originAddress: "Lô A3, KCN Tân Bình, Hồ Chí Minh",
        originLatitude: 10.762622,
        originLongitude: 106.660172,
        destinationCity: "Hà Nội",
        destinationAddress: "Kho chi nhánh Thực phẩm Xanh Việt, Hà Nội",
        destinationLatitude: 21.0278,
        destinationLongitude: 105.8342,
        assignedTruckId: "truck-001",
        assignedTruckNumber: "TRK-001",
        requestedPickupDate: "2026-05-06T06:00:00+07:00",
        requestedDeliveryDate: "2026-05-07T22:00:00+07:00",
        dispatchedAt: "2026-05-06T04:00:00+07:00",
        pickedUpAt: "2026-05-06T07:00:00+07:00",
        deliveredAt: "2026-05-07T20:00:00+07:00",
        notes: "Giao giờ hành chính",
      },
      error: null,
      isLoading: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTmsLoad>);
    vi.mocked(useTmsWorkspace).mockReturnValue({
      approvals: [],
      trucks: {
        data: {
          items: [
            {
              id: "truck-001",
              number: "TRK-001",
              licensePlate: "51C-123.45",
              mainDriverName: "Nguyễn Văn An",
              type: "SEMI_TRUCK",
              status: "in_use",
              currentLocationLatitude: 10.772622,
              currentLocationLongitude: 106.670172,
            },
          ],
        },
      },
    } as unknown as ReturnType<typeof useTmsWorkspace>);

    render(
      <MemoryRouter initialEntries={[`/tms/shipments/${validId}`]}>
        <Routes>
          <Route element={<ShipmentDetailPage />} path="/tms/shipments/:shipmentId" />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("shipment-detail-id")).toHaveTextContent("#1001");
    expect(screen.getByRole("list", { name: "Tiến trình vận hành lô hàng" })).toBeInTheDocument();
    expect(screen.getByText("Xe đầu kéo")).toBeInTheDocument();
    expect(screen.getByText("Đang vận hành")).toBeInTheDocument();
    expect(screen.getByText("Giao giờ hành chính")).toBeInTheDocument();
  });
});
