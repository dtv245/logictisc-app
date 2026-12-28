import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Refine, type DataProvider } from "@refinedev/core";
import { App as AntdApp, Table } from "antd";
import { I18nextProvider } from "react-i18next";
import type { i18n as I18nInstance } from "i18next";

import { initializeAppI18n } from "@/locales";
import { useLocalizedColumns } from "@/hooks/crud/useLocalizedColumns";
import { tripColumns } from "@/components/trips/columns";
import type { Trip } from "@/types/trips/trip.types";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

let i18nInstance: I18nInstance;

const mockDataProvider: DataProvider = {
  create: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["create"],
  deleteOne: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["deleteOne"],
  getApiUrl: () => "http://localhost:8080",
  getList: vi.fn(async () => ({ data: [], total: 0 })) as unknown as DataProvider["getList"],
  getMany: vi.fn(async () => ({ data: [] })) as unknown as DataProvider["getMany"],
  getOne: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["getOne"],
  update: vi.fn(async () => ({ data: { id: "1" } })) as unknown as DataProvider["update"],
};

beforeAll(async () => {
  i18nInstance = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
});

const renderWithProviders = (node: ReactNode) => {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <Refine
          dataProvider={mockDataProvider}
          resources={[
            {
              name: "trips",
              list: "/trips",
              show: "/trips/show/:id",
              edit: "/trips/edit/:id",
            },
          ]}
        >
          <I18nextProvider i18n={i18nInstance}>
            <AntdApp>{node}</AntdApp>
          </I18nextProvider>
        </Refine>
      </QueryClientProvider>
    </MemoryRouter>,
  );
};

describe("tripColumns", () => {
  const TableHarness = ({ data }: { data: Trip[] }) => {
    const columns = useLocalizedColumns(tripColumns);
    return <Table columns={columns} dataSource={data} pagination={false} rowKey="id" />;
  };

  it("cột Chuyến có link tới trang chi tiết và tên chuyến ở dòng dưới", () => {
    const sampleTrip: Trip = {
      id: "trip-101",
      number: 101,
      name: "Chuyến Hà Nội - Hải Phòng",
      status: "active",
      truckNumber: "29C-88888",
      totalDistance: 125.5,
    };

    renderWithProviders(<TableHarness data={[sampleTrip]} />);

    const link = screen.getByRole("link", { name: "101" });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/trips/show/trip-101");
    expect(screen.getByText("Chuyến Hà Nội - Hải Phòng")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mở 101" })).toHaveAttribute("href", "/trips/show/trip-101");
  });

  it("cột Km đổi dặm sang km: có số thật thì ghi số thật trên kế hoạch, chưa có thì chỉ ghi kế hoạch", () => {
    renderWithProviders(
      <TableHarness
        data={[
          { id: "a", number: 1, name: "A", status: "IN_PROGRESS", totalDistance: 100, actualDistanceMiles: 25, emptyMiles: 5 },
          { id: "b", number: 2, name: "B", status: "PLANNED", totalDistance: 1050 },
        ]}
      />,
    );

    const [ran, planned] = screen.getAllByRole("row").slice(1);
    expect(ran).toHaveTextContent("40trên 161");
    expect(ran).toHaveTextContent("8Đang chạy");
    expect(planned).toHaveTextContent("1.690");
    expect(planned).not.toHaveTextContent("trên");
    expect(tripColumns.find((col) => col.dataIndex === "totalDistance")?.align).toBe("right");
  });

  it("cột Phát lệnh chỉ ghi 'Chưa' cho chuyến đang chờ; chuyến đã chạy mà thiếu giờ thì để trống", () => {
    renderWithProviders(
      <TableHarness
        data={[
          { id: "a", number: 1, name: "A", status: "PLANNED", totalDistance: 1 },
          { id: "b", number: 2, name: "B", status: "IN_PROGRESS", totalDistance: 1 },
          { id: "c", number: 3, name: "C", status: "ACTIVE", totalDistance: 1, dispatchedAt: "2026-12-24T10:20:00+07:00" },
        ]}
      />,
    );

    const [waiting, running, dispatched] = screen.getAllByRole("row").slice(1);
    expect(waiting).toHaveTextContent("Chưa");
    expect(running).not.toHaveTextContent("Chưa");
    expect(dispatched).toHaveTextContent("24/12/2026");
  });

  it("cột totalDistance: hiển thị '—' khi null hoặc rỗng", () => {
    const sampleTripNull: Trip = {
      id: "trip-103",
      number: 103,
      name: "Chuyến mới tạo",
      status: "planned",
      truckNumber: null,
      totalDistance: null as unknown as number,
    };

    const { container } = renderWithProviders(<TableHarness data={[sampleTripNull]} />);

    const emptySpans = container.querySelectorAll(".table-cell-empty");
    expect(emptySpans.length).toBeGreaterThanOrEqual(1);
    expect(emptySpans[0]).toHaveTextContent("—");
  });

  it("cột status map chính xác các trạng thái TripStatus", () => {
    const sampleTrips: Trip[] = [
      { id: "1", number: 1, name: "T1", status: "PLANNED", totalDistance: 10 },
      { id: "2", number: 2, name: "T2", status: "ACTIVE", totalDistance: 20 },
      { id: "3", number: 3, name: "T3", status: "IN_PROGRESS", totalDistance: 30 },
      { id: "4", number: 4, name: "T4", status: "CANCELLED", totalDistance: 40 },
    ];

    renderWithProviders(<TableHarness data={sampleTrips} />);

    // Chữ của chuyến, không phải chữ chung: ACTIVE là đã phát lệnh, không phải "Hoạt động".
    expect(screen.getByRole("status", { name: "Chờ phát lệnh" })).toHaveClass("status-tag--warning");
    expect(screen.getByRole("status", { name: "Đã phát lệnh" })).toHaveClass("status-tag--processing");
    expect(screen.getByRole("status", { name: "Đang chạy" })).toHaveClass("status-tag--moving");
    expect(screen.getByRole("status", { name: "Đã hủy" })).toHaveClass("status-tag--neutral");
  });

  it("cột Thao tác cố định bên phải", () => {
    expect(tripColumns.find((col) => col.key === "actions")).toMatchObject({ align: "left", fixed: "right" });
  });
});
