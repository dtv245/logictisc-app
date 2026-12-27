import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { LegacyDispatchLink } from "@/router/LegacyDispatchLink";

const Location = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{`${pathname}${search}`}</div>;
};

describe("LegacyDispatchLink", () => {
  it.each([
    ["/tms/dispatch?tab=tracking&truck=1&vehicleFilter=risk", "/tms/live-tracking?truck=1&vehicleFilter=risk"],
    ["/tms/dispatch?shipment=a&decision=d&tab=approvals", "/tms/dispatch?shipment=a&decision=d"],
    ["/tms/approvals?decision=d", "/tms/dispatch?decision=d"],
    ["/tms/approvals", "/tms/dispatch"],
    ["/tms/dispatch?shipment=a", "/tms/dispatch?shipment=a"],
    ["/tms/dispatch?tab=history", "/tms/dispatch?tab=history"],
  ])("%s mở %s", (from, to) => {
    render(
      <MemoryRouter initialEntries={[from]}>
        <Routes>
          <Route path="/tms/approvals" element={<LegacyDispatchLink />} />
          <Route path="/tms/dispatch" element={<LegacyDispatchLink><Location /></LegacyDispatchLink>} />
          <Route path="/tms/live-tracking" element={<Location />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("location").textContent).toBe(to);
  });
});
