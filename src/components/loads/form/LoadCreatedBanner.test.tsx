import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { LoadCreatedBanner } from "@/components/loads/form/LoadCreatedBanner";
import type { LoadView } from "@/types/handoff.generated";

const load = {
  id: "load-1",
  number: 1042,
  customerName: "Công ty An Phát",
  originAddressCity: "Hồ Chí Minh",
  destinationAddressCity: "Hà Nội",
  requestedPickupDate: "2026-12-20T01:00:00Z",
} as LoadView;

const Location = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="location">{pathname + search}</div>;
};

const renderBanner = (itemsError?: string, onClose = vi.fn()) =>
  render(
    <MemoryRouter initialEntries={["/loads/create"]}>
      <LoadCreatedBanner created={{ load, ...(itemsError ? { itemsError } : {}) }} onClose={onClose} />
      <Location />
    </MemoryRouter>,
  );

describe("LoadCreatedBanner", () => {
  it("nói đơn nào vừa tạo và dẫn sang xếp xe cho đúng đơn đó", () => {
    renderBanner();
    const banner = screen.getByTestId("load-created-banner");
    expect(banner).toHaveTextContent("Đã tạo đơn 1042");
    expect(banner).toHaveTextContent("Công ty An Phát, Hồ Chí Minh → Hà Nội");
    fireEvent.click(screen.getByRole("link", { name: "Xếp xe cho đơn này" }));
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/tms\/dispatch\?.*load-1/);
  });

  it("mở được giấy vận tải của đơn vừa tạo", () => {
    renderBanner();
    fireEvent.click(screen.getByRole("link", { name: "In giấy vận tải" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/loads/load-1/shipping-confirmation");
  });

  it("dòng hàng chưa lưu được thì cảnh báo và dẫn về đơn để nhập lại", () => {
    renderBanner("Máy chủ đang bận.");
    expect(screen.getByTestId("load-created-banner")).toHaveTextContent("Chưa lưu được các dòng hàng: Máy chủ đang bận.");
    expect(screen.queryByRole("link", { name: "Xếp xe cho đơn này" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mở đơn" })).toHaveAttribute("href", "/loads/show/load-1");
  });

  it("đóng được dải báo", () => {
    const onClose = vi.fn();
    renderBanner(undefined, onClose);
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
