import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, useLocation } from "react-router-dom";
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

import { TripCreate } from "@/pages/trips/create";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

const OpenedTrip = () => <p>Đã mở {useLocation().pathname}</p>;
const OPENED = {
  at: { path: "/trips/create", url: "/trips/create" },
  others: <Route element={<OpenedTrip />} path="/trips/show/:id" />,
};
const submitDrawer = () => fireEvent.click(screen.getByRole("button", { name: "Tạo chuyến" }));

describe("TripCreate page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    planningMocks.attachLoad.mockResolvedValue({ tripId: "trip-new", tripVersion: 1, stops: [] });
  });

  it("dùng TripForm thống nhất đơn vị km, ẩn status và gửi payload đã đổi sang dặm", async () => {
    const { create } = await renderWithRefine(<TripCreate />, {
      created: {
        id: "trip-new",
        number: 205,
        version: 0,
        name: "Tuyến Hà Nội - Hải Phòng",
        status: "PLANNED",
        totalDistance: tripKmToMiles(120),
      },
    });

    expect(screen.getByText("km")).toBeInTheDocument();
    expect(screen.queryByLabelText(/trạng thái|status/i)).not.toBeInTheDocument();

    fillField(/Tên chuyến xe/i, "Tuyến Hà Nội - Hải Phòng");
    fillField(/Tổng quãng đường dự kiến/i, "120");

    const submitBtn = screen.getByRole("button", { name: /Thêm mới|Tạo|Create/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0].resource).toBe("trips");
      expect(create.mock.calls[0][0].variables).toEqual({
        name: "Tuyến Hà Nội - Hải Phòng",
        status: "PLANNED",
        totalDistance: tripKmToMiles(120),
      });
    });
  });

  describe("trong ngăn 680", () => {
    it("nhập km, đổi sang dặm theo CreateTripRequest và mở đúng chuyến vừa tạo", async () => {
      const { create } = await renderWithRefine(<TripCreate inDrawer />, {
        ...OPENED,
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

      await screen.findByRole("dialog");
      expect(screen.getByText("km")).toBeInTheDocument();
      fillField(/Tên chuyến xe/i, "Tuyến HCM - Bình Dương");
      fillField(/Tổng quãng đường dự kiến/i, "240.5");
      submitDrawer();

      await waitFor(() => {
        expect(create).toHaveBeenCalledTimes(1);
        expect(create.mock.calls[0][0].resource).toBe("trips");
        expect(create.mock.calls[0][0].variables).toEqual({
          name: "Tuyến HCM - Bình Dương",
          status: "PLANNED",
          totalDistance: tripKmToMiles(240.5),
        });
        expect(planningMocks.attachLoad).not.toHaveBeenCalled();
        expect(screen.getByText("Đã mở /trips/show/trip-001")).toBeInTheDocument();
      });
    });

    it("tự gắn đơn hàng ban đầu sau khi tạo chuyến nếu người dùng chọn Load", async () => {
      await renderWithRefine(<TripCreate inDrawer />, {
        ...OPENED,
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

      await screen.findByRole("dialog");
      fillField(/Tên chuyến xe/i, "Tuyến HCM - Đồng Nai");
      fillField(/Tổng quãng đường dự kiến/i, "100");

      const loadPicker = screen.getByLabelText(/Đơn hàng cần gắn vào chuyến/i);
      fireEvent.mouseDown(loadPicker);
      const option = await screen.findByText(/#77 · Hàng điện tử/i);
      fireEvent.click(option);

      submitDrawer();

      await waitFor(() => {
        expect(planningMocks.attachLoad).toHaveBeenCalledWith("trip-002", {
          loadId: "load-77",
          expectedVersion: 0,
        });
        expect(screen.getByText("Đã mở /trips/show/trip-002")).toBeInTheDocument();
      });
    });

    it("L-14: quãng đường để trống lúc đầu và không nhận 0 km", async () => {
      const { create } = await renderWithRefine(<TripCreate inDrawer />, OPENED);
      await screen.findByRole("dialog");
      expect(screen.getByLabelText(/Tổng quãng đường dự kiến/i)).toHaveValue("");

      fillField(/Tên chuyến xe/i, "Chuyến 0 km");
      fillField(/Tổng quãng đường dự kiến/i, "0");
      submitDrawer();

      expect(await screen.findByText(/lớn hơn 0/i)).toBeInTheDocument();
      expect(create).not.toHaveBeenCalled();
    });

    it("L-12: làm mờ đơn không gắn được kèm lý do, hiện trạng thái và tải trọng xe, và báo rõ khi gắn đơn hỏng", async () => {
      planningMocks.attachLoad.mockRejectedValueOnce({
        code: "LOAD_ON_ANOTHER_TRIP",
        message: "Đơn đã thuộc chuyến khác",
        statusCode: 409,
      });
      await renderWithRefine(<TripCreate inDrawer />, {
        ...OPENED,
        created: {
          id: "trip-003",
          number: 110,
          version: 0,
          name: "Tuyến test L-12",
          status: "PLANNED",
          totalDistance: tripKmToMiles(80),
        },
        lists: {
          loads: [
            { id: "load-ok", number: 78, name: "Hàng sẵn sàng", status: "OPEN" },
            { id: "load-moving", number: 79, name: "Hàng đang chạy", status: "IN_TRANSIT" },
            { id: "load-other", number: 80, name: "Hàng chuyến khác", status: "ASSIGNED", tripId: "trip-other" },
          ],
          trucks: [
            { id: "trk-1", number: "TRK-10", licensePlate: "51C-888.88", status: "AVAILABLE", vehicleCapacity: 8000 },
          ],
        },
      });

      await screen.findByRole("dialog");
      // Xe tải hiện thêm trạng thái và tải trọng.
      fireEvent.mouseDown(screen.getByLabelText(/Xe tải thực hiện/i));
      expect(await screen.findByText(/Sẵn sàng · 8\.000 kg/)).toBeInTheDocument();

      // Đơn đang chạy và đơn thuộc chuyến khác bị làm mờ kèm lý do.
      fireEvent.mouseDown(screen.getByLabelText(/Đơn hàng cần gắn vào chuyến/i));
      expect(await screen.findByText(/Đã thuộc chuyến khác|Đơn đã thuộc chuyến khác/)).toBeInTheDocument();
      expect(await screen.findByText(/không gắn được/)).toBeInTheDocument();

      // Chọn đơn hợp lệ nhưng backend từ chối 409 khi gắn: báo rõ chuyến đã tạo, đơn chưa gắn và nút Mở chuyến xe.
      fireEvent.click(await screen.findByText(/#78 · Hàng sẵn sàng/));
      fillField(/Tên chuyến xe/i, "Tuyến test L-12");
      fillField(/Tổng quãng đường dự kiến/i, "80");
      submitDrawer();

      expect(await screen.findByText(/Đã tạo chuyến xe nhưng chưa gắn được đơn hàng/)).toBeInTheDocument();
      expect(await screen.findByText(/Chuyến #110 đã được tạo/)).toBeInTheDocument();
      expect(await screen.findByRole("button", { name: "Mở chuyến xe" })).toBeInTheDocument();
    });
  });
});
