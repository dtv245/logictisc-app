import { fireEvent, render, screen } from "@testing-library/react";
import type { CrudFilter } from "@refinedev/core";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TripList } from "@/pages/trips/list";

interface ListProps {
  extraButtons: ReactNode;
  headerButtons: () => ReactNode;
  initialFilters?: CrudFilter[];
  quickView: (props: { id?: string; onClose: () => void }) => ReactNode;
  resource: string;
}

const received = vi.hoisted(() => ({ props: [] as unknown[], allowed: new Set<string>() }));

vi.mock("@refinedev/core", () => ({
  useCan: ({ action, resource }: { action: string; resource: string }) => ({
    data: { can: received.allowed.has(`${resource}:${action}`) },
  }),
}));
vi.mock("@/components/crud/ResourceListPage", () => ({
  ResourceListPage: (props: ListProps) => {
    received.props.push(props);
    return (
      <div data-testid="resource-list-page">
        {props.resource}
        {props.extraButtons}
        {/* Trang chung chỉ gọi hàm này khi người dùng được tạo, xem ResourceListPage.createButton.test.tsx. */}
        {received.allowed.has("trips:create") ? props.headerButtons() : null}
        {props.quickView({ id: "trip-9", onClose: () => undefined })}
      </div>
    );
  },
}));
vi.mock("@/components/trips/TripQuickView", () => ({
  TripQuickView: ({ id }: { id?: string }) => <div>{`xem nhanh ${id}`}</div>,
}));

const Address = () => {
  const loc = useLocation();
  return (
    <>
      <output data-testid="address">{loc.pathname}</output>
      <output data-testid="bg">{(loc.state as { backgroundLocation?: { pathname?: string } } | null)?.backgroundLocation?.pathname ?? ""}</output>
    </>
  );
};
const renderList = (address = "/trips") =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <TripList />
      <Address />
    </MemoryRouter>,
  );

describe("TripList", () => {
  beforeEach(() => {
    received.props.length = 0;
    received.allowed = new Set(["loads:list", "trips:create"]);
  });

  it("is a table of trips filtered by the truck in ?truck=, with its own quick view", () => {
    renderList("/trips?truck=x");

    expect(screen.getByTestId("resource-list-page")).toHaveTextContent("trips");
    expect((received.props.at(-1) as ListProps).initialFilters).toEqual([
      { field: "truckId", operator: "eq", value: "x" },
    ]);
    expect(screen.getByText("xem nhanh trip-9")).toBeInTheDocument();
  });

  it("opens the truck map from the header", () => {
    renderList();
    fireEvent.click(screen.getByRole("button", { name: /tripList\.viewOnMap|Xem trên bản đồ/ }));
    expect(screen.getByTestId("address")).toHaveTextContent("/tms/live-tracking");
  });

  it("opens the create drawer route over /trips when clicking create", () => {
    renderList("/trips");
    fireEvent.click(screen.getByRole("link", { name: /tripList\.create|Tạo chuyến/ }));
    expect(screen.getByTestId("address")).toHaveTextContent("/trips/create");
    expect(screen.getByTestId("bg")).toHaveTextContent("/trips");
  });

  it("hides the map and create buttons from people without those permissions", () => {
    received.allowed = new Set();
    renderList();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
