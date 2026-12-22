import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { TmsFlowRoot } from "@/pages/tms-flow/TmsFlowRoot";

describe("TmsFlowRoot", () => {
  it("renders nested TMS content without a create-load action", () => {
    render(
      <MemoryRouter initialEntries={["/tms"]}>
        <Routes>
          <Route element={<TmsFlowRoot />} path="/tms">
            <Route element={<p>Trang TMS</p>} index />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Trang TMS")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tạo lô hàng" })).toBeNull();
  });
});
