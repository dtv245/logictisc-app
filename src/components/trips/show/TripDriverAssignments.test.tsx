import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const assignDriver = vi.fn();
const unassignDriver = vi.fn();

vi.mock("@/hooks/trips/useTripDriverAssignments", () => ({
  useTripDriverAssignments: () => ({
    drivers: [
      {
        id: "assign-1",
        tripId: "trip-1",
        driverId: "drv-active",
        driverName: "Nguyễn Văn A",
        assignmentType: "PRIMARY",
        assignedAt: "2026-12-20T00:00:00Z",
        effectiveFrom: "2026-12-20T00:00:00Z",
        effectiveTo: null,
        plannedMiles: 100,
        actualMiles: null,
        isActive: true,
      },
    ],
    isLoading: false,
    isError: false,
    error: null,
    isSubmitting: false,
    assignDriver,
    unassignDriver,
    refetch: vi.fn(),
  }),
}));

import { TripDriverAssignments } from "@/components/trips/show/TripDriverAssignments";
import { renderWithRefine } from "@/tests/fixtures/renderWithRefine";
import { tripKmToMiles } from "@/utils/trips/tripDisplay";

describe("TripDriverAssignments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    assignDriver.mockResolvedValue(true);
  });

  it("chọn tài xế qua EntityPicker (loại trừ tài xế đang hiệu lực) thay vì nhập UUID tay", async () => {
    await renderWithRefine(<TripDriverAssignments tripId="trip-1" canManage={true} />, {
      lists: {
        drivers: [
          { id: "drv-active", firstName: "Nguyễn", lastName: "Văn A", email: "a@example.com" },
          { id: "drv-2", firstName: "Trần", lastName: "Văn B", email: "b@example.com" },
        ],
      },
    });

    fireEvent.click(screen.getByTestId("assign-driver-btn"));
    await screen.findByTestId("assign-driver-modal");

    expect(screen.queryByTestId("driver-id-input")).not.toBeInTheDocument();

    const driverSelect = screen.getByRole("combobox", { name: /^Tài xế$/i });
    fireEvent.mouseDown(driverSelect);

    expect(await screen.findByText("Trần Văn B (b@example.com)")).toBeInTheDocument();
    expect(screen.queryByText("Nguyễn Văn A (a@example.com)")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Trần Văn B (b@example.com)"));
    fireEvent.change(screen.getByLabelText(/Quãng đường dự kiến/i), { target: { value: "320" } });

    const okBtn = screen.getByRole("button", { name: "Phân công" });
    fireEvent.click(okBtn);

    await waitFor(() => {
      expect(assignDriver).toHaveBeenCalledWith(
        expect.objectContaining({
          driverId: "drv-2",
          assignmentType: "PRIMARY",
          plannedMiles: tripKmToMiles(320),
        }),
        expect.objectContaining({ silentError: true }),
      );
    });
  });
});
