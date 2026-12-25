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

import { TripCreate } from "@/pages/trips/create";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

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
});
