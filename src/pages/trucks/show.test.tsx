import { useCan, useShow } from "@refinedev/core";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Truck } from "@/types/trucks/truck.types";

import { TruckShow } from "@/pages/trucks/show";

vi.mock("@refinedev/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@refinedev/core")>();
  return {
    ...actual,
    useCan: vi.fn(() => ({ data: { can: true } })),
    useShow: vi.fn(),
  };
});

const mockedUseShow = vi.mocked(useShow);
const mockedUseCan = vi.mocked(useCan);

const fullTruck: Truck = {
  id: "truck-001",
  number: "TRK-102",
  type: "SEMI_TRUCK",
  status: "in_use",
  vehicleCapacity: 46_000,
  make: "Freightliner",
  model: "Cascadia",
  year: 2024,
  vin: "1FUJGLDR5CSBM1234",
  licensePlate: "29H-12345",
  licensePlateState: "HN",
  mainDriverId: "driver-1",
  mainDriverName: "Nguyễn Văn An",
  secondaryDriverId: "driver-2",
  secondaryDriverName: "Trần Minh Đức",
  isHazmatPlacarded: true,
  adrEquipmentIsAdrCertified: true,
  adrEquipmentAllowedClasses: "3, 8",
  currentLocationLatitude: 21.02776,
  currentLocationLongitude: 105.83416,
  version: 4,
};

const renderTruckShow = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <TruckShow />
    </MemoryRouter>,
  );

describe("TruckShow page", () => {
  beforeEach(() => {
    mockedUseCan.mockReturnValue({ data: { can: true } } as never);
  });

  it("renders Vietnamese labels, KPIs, ADR classes, drivers, and GPS without raw emojis", () => {
    mockedUseShow.mockReturnValue({
      queryResult: {
        data: { data: fullTruck },
        isLoading: false,
        isFetching: false,
        isError: false,
        refetch: vi.fn(),
      },
    } as never);

    renderTruckShow();

    expect(screen.getByTestId("truck-show-number")).toHaveTextContent("#TRK-102");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Freightliner Cascadia (2024)",
    );
    expect(screen.getAllByText("Đang vận hành").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Xe đầu kéo").length).toBeGreaterThan(0);
    expect(screen.getAllByText("46.000 lbs").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Có biển Hazmat").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Đạt chuẩn ADR").length).toBeGreaterThan(0);
    expect(screen.getByText("Lớp 3")).toBeInTheDocument();
    expect(screen.getByText("Lớp 8")).toBeInTheDocument();
    expect(screen.getAllByText("Nguyễn Văn An").length).toBeGreaterThan(0);
    expect(screen.getByText("Trần Minh Đức")).toBeInTheDocument();
    expect(screen.getAllByText("21.02776° N, 105.83416° E").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Mở trên Google Maps/i })).toHaveAttribute(
      "href",
      expect.stringContaining("google.com/maps"),
    );
    expect(screen.queryByText(/Hazmat Placarded/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ADR Certified/i)).not.toBeInTheDocument();
  });

  it("renders clean fallbacks when optional fields are missing without empty parentheses", () => {
    mockedUseShow.mockReturnValue({
      queryResult: {
        data: {
          data: {
            id: "truck-002",
            number: "TRK-205",
            type: "BOX_TRUCK",
            status: "available",
            vehicleCapacity: 15_000,
            licensePlate: "51C-88899",
            licensePlateState: null,
            make: null,
            model: null,
            year: null,
            vin: null,
            mainDriverId: null,
            mainDriverName: null,
            secondaryDriverId: null,
            secondaryDriverName: null,
            isHazmatPlacarded: false,
            adrEquipmentIsAdrCertified: false,
            adrEquipmentAllowedClasses: null,
            currentLocationLatitude: null,
            currentLocationLongitude: null,
          } satisfies Truck,
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        refetch: vi.fn(),
      },
    } as never);

    renderTruckShow();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Xe tải thùng · TRK-205",
    );
    expect(screen.getAllByText("Sẵn sàng").length).toBeGreaterThan(0);
    expect(screen.getAllByText("51C-88899").length).toBeGreaterThan(0);
    expect(screen.queryByText(/\(\)/)).not.toBeInTheDocument();
    expect(screen.getByText("Chưa phân công tài xế chính")).toBeInTheDocument();
    expect(screen.getByText("Không có tài xế phụ")).toBeInTheDocument();
    expect(screen.getByText("Chưa có dữ liệu định vị")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Mở trên Google Maps/i })).not.toBeInTheDocument();
  });

  it("renders error alert and allows retrying", () => {
    const refetch = vi.fn();
    mockedUseShow.mockReturnValue({
      queryResult: {
        data: undefined,
        isLoading: false,
        isFetching: false,
        isError: true,
        error: { message: "Không tìm thấy xe" },
        refetch,
      },
    } as never);

    renderTruckShow();

    expect(screen.getByText("Không thể tải thông tin phương tiện")).toBeInTheDocument();
    expect(screen.getByText("Không tìm thấy xe")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
