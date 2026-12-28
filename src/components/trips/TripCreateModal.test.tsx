import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const planningMocks = vi.hoisted(() => ({
  attachLoad: vi.fn(),
  detachLoad: vi.fn(),
  reorderStops: vi.fn(),
}));

vi.mock("@/hooks/trips/useTripPlanning", () => ({
  useTripPlanningActions: () => ({
    ...planningMocks,
    isSubmitting: false,
  }),
  useTripEta: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

import { TripCreateModal } from "@/components/trips/TripCreateModal";
import { fillField, openButton, openPopup, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

describe("TripCreateModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    planningMocks.attachLoad.mockResolvedValue({ tripId: "trip-001", tripVersion: 2, stops: [] });
  });

  it("nhập km, đổi sang dặm theo CreateTripRequest và trả về TripView qua onCreated", async () => {
    const onCreated = vi.fn();
    const { create } = await renderWithRefine(<TripCreateModal onCreated={onCreated} trigger={openButton} />, {
      created: {
        id: "trip-001",
        number: 108,
        version: 1,
        name: "Tuyến HCM - Bình Dương",
        status: "PLANNED",
        totalDistance: tripKmToMiles(240.5),
        truckNumber: "TRK-102",
      },
    });

    await openPopup();
    expect(screen.getByText("km")).toBeInTheDocument();
    fillField(/Tên chuyến xe/i, "Tuyến HCM - Bình Dương");
    fillField(/Tổng quãng đường dự kiến/i, "240.5");
    submitPopup();

    await waitFor(() => {
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0].resource).toBe("trips");
      expect(create.mock.calls[0][0].variables).toEqual({
        name: "Tuyến HCM - Bình Dương",
        status: "PLANNED",
        totalDistance: tripKmToMiles(240.5),
      });
      expect(planningMocks.attachLoad).not.toHaveBeenCalled();
      expect(onCreated).toHaveBeenCalledWith(
        expect.objectContaining({ id: "trip-001", number: 108, truckNumber: "TRK-102" }),
      );
    });
  });

  it("tự gắn đơn hàng ban đầu sau khi tạo chuyến nếu người dùng chọn Load", async () => {
    const onCreated = vi.fn();
    await renderWithRefine(<TripCreateModal onCreated={onCreated} trigger={openButton} />, {
      created: {
        id: "trip-002",
        number: 109,
        version: 0,
        name: "Tuyến HCM - Đồng Nai",
        status: "PLANNED",
        totalDistance: tripKmToMiles(100),
      },
      lists: {
        loads: [{ id: "load-77", number: 77, name: "Hàng điện tử", status: "draft" }],
      },
    });

    await openPopup();
    fillField(/Tên chuyến xe/i, "Tuyến HCM - Đồng Nai");
    fillField(/Tổng quãng đường dự kiến/i, "100");

    const loadPicker = screen.getByLabelText(/Đơn hàng cần gắn vào chuyến/i);
    fireEvent.mouseDown(loadPicker);
    const option = await screen.findByText(/#77 · Hàng điện tử/i);
    fireEvent.click(option);

    submitPopup();

    await waitFor(() => {
      expect(planningMocks.attachLoad).toHaveBeenCalledWith("trip-002", {
        loadId: "load-77",
        expectedVersion: 0,
      });
      expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: "trip-002" }));
    });
  });

  it("L-14: quãng đường để trống lúc đầu và không nhận 0 km", async () => {
    const { create } = await renderWithRefine(<TripCreateModal trigger={openButton} />);
    await openPopup();
    expect(screen.getByLabelText(/Tổng quãng đường dự kiến/i)).toHaveValue("");

    fillField(/Tên chuyến xe/i, "Chuyến 0 km");
    fillField(/Tổng quãng đường dự kiến/i, "0");
    submitPopup();

    expect(await screen.findByText(/lớn hơn 0/i)).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });
});
