import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { TripShow } from "@/pages/trips/show";

vi.mock("@refinedev/core", () => ({
  useCan: () => ({ data: { can: true } }),
  useShow: () => ({ queryResult: { data: { data: { id: "1", number: 38, name: "Chuyến", status: "PLANNED", completedAt: "2026-11-01T00:00:00Z" } } } }),
}));
vi.mock("@refinedev/antd", () => ({
  Show: ({
    children,
    "data-testid": testId,
  }: {
    children: ReactNode;
    "data-testid"?: string;
  }) => <div data-testid={testId}>{children}</div>,
  TextField: ({ value }: { value: ReactNode }) => <span>{value}</span>,
}));
vi.mock("@/features/trips/components/TripStopsTimeline", () => ({ TripStopsTimeline: () => null }));
vi.mock("@/features/trips/components/TripMileageSummary", () => ({ TripMileageSummary: () => null }));

describe("thông tin hoàn tất chuyến", () => {
  it("dùng header và tabs cùng ngôn ngữ thiết kế với màn đơn hàng", () => {
    render(
      <MemoryRouter initialEntries={["/trips/show/1"]}>
        <TripShow />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("trip-detail-header")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Chuyến #38" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("trip-show-page")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /tổng quan/i })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /lộ trình & điểm dừng/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("trip-overview-panel")).toBeInTheDocument();
  });

  it("cảnh báo khi chuyến chưa hoàn tất đã có thời điểm hoàn tất", () => {
    render(
      <MemoryRouter initialEntries={["/trips/show/1"]}>
        <TripShow />
      </MemoryRouter>,
    );
    // Cảnh báo phải thấy ngay, không nằm sau tab Chi tiết.
    expect(screen.getByText(/Dữ liệu không nhất quán/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /chi tiết đầy đủ|full details/i }));
    expect(screen.getByText(/Dữ liệu không nhất quán/)).toBeInTheDocument();
    // Timestamp vẫn được hiển thị, kèm nhãn cảnh báo thay vì bị ẩn.
    expect(screen.getByText("Không nhất quán")).toBeInTheDocument();
  });
});
