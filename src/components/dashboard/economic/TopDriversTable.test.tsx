import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { TopDriversTable } from "@/components/dashboard/economic/TopDriversTable";
import type { DriverRow } from "@/utils/dashboard/economicOverview";

const drivers: DriverRow[] = [
  { id: "driver-one", rank: 1, name: "Tài xế Một", initials: "TM", completedLoads: 3, totalMiles: 90, loadsPercent: 100, revenue: 129_000_000, onTimePercent: 100, score: 100, exceptionsCount: 0 },
  { id: "driver-two", rank: 2, name: "Tài xế Hai", initials: "TH", completedLoads: 1, totalMiles: 30, loadsPercent: 33, revenue: 43_000_000, onTimePercent: 100, score: 70, exceptionsCount: 0 },
];

const LocationProbe = () => {
  const location = useLocation();
  return <output data-testid="current-location">{location.pathname}{location.search}</output>;
};

describe("TopDriversTable", () => {
  it("scales completed-load bars against the highest count and explains ranking score", () => {
    render(
      <MemoryRouter>
        <TopDriversTable drivers={drivers} state={{ isLoading: false, error: null, isForbidden: false }} isSample={false} />
      </MemoryRouter>,
    );

    const rows = screen.getAllByRole("link", { name: /Xem lịch sử chuyến của/ });
    expect((rows[0]?.querySelector(".ops-progress-mini__bar i") as HTMLElement).style.width).toBe("100%");
    expect(Number.parseFloat((rows[1]?.querySelector(".ops-progress-mini__bar i") as HTMLElement).style.width)).toBeCloseTo(100 / 3);
    expect(screen.getByText("Quãng đường")).toBeInTheDocument();
    expect(screen.getByLabelText("Công thức điểm xếp hạng")).toBeInTheDocument();
  });

  it("opens the driver's trip-history tab when a row is activated", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/dashboard" element={<>
            <TopDriversTable drivers={drivers} state={{ isLoading: false, error: null, isForbidden: false }} isSample={false} />
            <LocationProbe />
          </>} />
          <Route path="/drivers/show/:id" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Xem lịch sử chuyến của Tài xế Hai" }));
    expect(screen.getByTestId("current-location")).toHaveTextContent("/drivers/show/driver-two?tab=trips");
  });
});
