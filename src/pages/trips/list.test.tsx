import { render, screen } from "@testing-library/react";
import type { CrudFilter } from "@refinedev/core";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { TripList } from "@/pages/trips/list";

const received = vi.hoisted(() => ({ props: [] as Array<{ resource: string; initialFilters?: CrudFilter[] }> }));

vi.mock("@/components/crud/ResourceListPage", () => ({
  ResourceListPage: (props: { resource: string; initialFilters?: CrudFilter[] }) => {
    received.props.push(props);
    return <div data-testid="resource-list-page">{props.resource}</div>;
  },
}));
vi.mock("@refinedev/antd", () => ({ CreateButton: () => null }));
vi.mock("@/components/trips/TripCreateModal", () => ({ TripCreateModal: () => null }));

describe("TripList", () => {
  it("is a table of trips filtered by the truck in ?truck=", () => {
    render(
      <MemoryRouter initialEntries={["/trips?truck=x"]}>
        <TripList />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("resource-list-page")).toHaveTextContent("trips");
    expect(received.props.at(-1)?.initialFilters).toEqual([{ field: "truckId", operator: "eq", value: "x" }]);
  });
});
