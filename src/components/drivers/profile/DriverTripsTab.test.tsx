import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DriverTripsTab } from "@/components/drivers/profile/DriverTripsTab";
import { useDriverTrips } from "@/hooks/drivers/useDriverTrips";
import { tripFixture } from "@/tests/fixtures/driverRecords";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const truck = { id: "truck-1", licensePlate: "51C-482.16", mainDriverId: "driver-1", number: "TRK-101", secondaryDriverId: null, status: "available" };
const trucks = vi.hoisted(() => ({ items: [] as object[] }));
vi.mock("@/hooks/tms-flow/useTmsQueries", () => ({ useTmsTrucks: () => ({ data: trucks, refetch: vi.fn() }) }));

const Tab = () => <DriverTripsTab trips={useDriverTrips("driver-1")} />;
const show = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<Tab />, {
    lists: { trips: [tripFixture({ actualDistanceMiles: 62.14, dispatchedAt: new Date().toISOString() })] },
    ...options,
  });

const filtersOf = (getList: Awaited<ReturnType<typeof show>>["getList"]) => getList.mock.calls.map(([{ filters }]) => filters);

describe("DriverTripsTab", () => {
  beforeEach(() => {
    trucks.items = [truck];
  });

  it("liệt kê chuyến của xe tài xế đang giữ và cộng km trong tháng", async () => {
    const { getList } = await show();

    expect(await screen.findByRole("link", { name: "38" })).toHaveAttribute("href", "/trips/show/trip-1");
    expect(screen.getByText("Bắc Nam")).toBeInTheDocument();
    expect(screen.getByText(/1 chuyến, 100 km/)).toBeInTheDocument();
    expect(screen.getByText(/51C-482\.16/)).toBeInTheDocument();
    expect(filtersOf(getList)).toContainEqual([{ field: "truckId", operator: "eq", value: "truck-1" }]);
  });

  it("tài xế chưa giữ xe nào thì nói rõ và không hỏi danh sách chuyến", async () => {
    trucks.items = [{ ...truck, mainDriverId: "driver-2" }];
    const { getList } = await show();

    expect(await screen.findByText(/chưa giữ xe nào/)).toBeInTheDocument();
    expect(JSON.stringify(filtersOf(getList))).not.toContain("truckId");
  });

  it("tải lỗi thì cho thử lại", async () => {
    const failures: Record<string, Error> = { "trips:list": new Error("Hỏng") };
    await show({ failures });
    const retry = await screen.findByRole("button", { name: "Thử lại" });
    delete failures["trips:list"];
    fireEvent.click(retry);

    expect(await screen.findByRole("link", { name: "38" })).toBeInTheDocument();
  });
});
