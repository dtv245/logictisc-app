import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { LegacyDispatchTabRedirect } from "@/router/LegacyDispatchTabRedirect";

const Location = () => {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
};

describe("LegacyDispatchTabRedirect", () => {
  it("sends /tms/live-tracking?truck=1 to the tracking tab and keeps the query", () => {
    render(
      <MemoryRouter initialEntries={["/tms/live-tracking?truck=1"]}>
        <Routes>
          <Route path="/tms/live-tracking" element={<LegacyDispatchTabRedirect tab="tracking" />} />
          <Route path="/tms/dispatch" element={<Location />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("location")).toHaveTextContent("/tms/dispatch?truck=1&tab=tracking");
  });
});
