import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { ShipmentRedirectPage } from "@/pages/tms-flow/ShipmentRedirectPage";

const Location = () => {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
};

describe("ShipmentRedirectPage", () => {
  it("sends the old TMS shipment URL to the load detail dispatch tab", () => {
    render(
      <MemoryRouter initialEntries={["/tms/shipments/5a6d24e0-ba7d-4fac-af1c-2548964fcb2a"]}>
        <Routes>
          <Route path="/tms/shipments/:shipmentId" element={<ShipmentRedirectPage />} />
          <Route path="*" element={<Location />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("location")).toHaveTextContent(
      "/loads/show/5a6d24e0-ba7d-4fac-af1c-2548964fcb2a?tab=dispatch",
    );
  });
});
