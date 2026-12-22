import { waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TripCreateModal } from "@/components/trips/TripCreateModal";
import { fillField, openButton, openPopup, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";

describe("TripCreateModal", () => {
  it("gửi đúng các trường chuẩn CreateTripRequest và trả về TripView qua onCreated", async () => {
    const onCreated = vi.fn();
    const { create } = await renderWithRefine(<TripCreateModal onCreated={onCreated} trigger={openButton} />, {
      created: {
        id: "trip-001",
        number: 108,
        version: 1,
        name: "Tuyến Dallas - Houston",
        status: "planned",
        totalDistance: 240.5,
        truckNumber: "TRK-102",
      },
    });

    await openPopup();
    fillField(/Tên chuyến xe/i, "Tuyến Dallas - Houston");
    fillField(/Tổng quãng đường dự kiến/i, "240.5");
    submitPopup();

    await waitFor(() => {
      expect(create).toHaveBeenCalledTimes(1);
      expect(create.mock.calls[0][0].resource).toBe("trips");
      expect(create.mock.calls[0][0].variables).toEqual({
        name: "Tuyến Dallas - Houston",
        status: "draft",
        totalDistance: 240.5,
      });
      expect(onCreated).toHaveBeenCalledWith(
        expect.objectContaining({ id: "trip-001", number: 108, truckNumber: "TRK-102" }),
      );
    });
  });
});
