import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { TripShow } from "@/pages/trips/show";

vi.mock("@refinedev/core", () => ({
  useCan: () => ({ data: { can: true } }),
  useShow: () => ({
    queryResult: {
      data: {
        data: {
          id: "1",
          number: 38,
          version: 2,
          name: "Chuyến",
          status: "PLANNED",
          completedAt: "2026-11-01T00:00:00Z",
        },
      },
    },
  }),
}));
vi.mock("@refinedev/antd", () => ({
  Show: ({
    children,
    "data-testid": testId,
  }: {
    children: ReactNode;
    "data-testid"?: string;
  }) => <div data-testid={testId}>{children}</div>,
  useSelect: () => ({ selectProps: { options: [] } }),
}));
vi.mock("@/components/trips/show/TripStopsTimeline", () => ({ TripStopsTimeline: () => null }));
vi.mock("@/components/trips/show/TripMileageSummary", () => ({ TripMileageSummary: () => null }));

describe("thông tin hoàn tất chuyến", () => {
  it("dùng header và 3 tabs gọn gàng (đã gộp Chi tiết đầy đủ vào Tổng quan)", () => {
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
    expect(
      screen.getByRole("tab", { name: /phân công tài xế/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("tab", { name: /chi tiết đầy đủ|full details/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("trip-overview-panel")).toBeInTheDocument();
  });

  it("cảnh báo ngay trên Tổng quan khi chuyến chưa hoàn tất đã có thời điểm hoàn tất", () => {
    render(
      <MemoryRouter initialEntries={["/trips/show/1"]}>
        <TripShow />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Dữ liệu không nhất quán/)).toBeInTheDocument();
    expect(screen.getByText("Không nhất quán")).toBeInTheDocument();
    expect(screen.getByTestId("trip-info-card")).toHaveTextContent("v2");
  });
});
