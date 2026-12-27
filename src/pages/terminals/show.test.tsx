import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { TerminalShow } from "@/pages/terminals/show";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/hooks/terminals/useParkedTrucks", () => ({ useParkedTrucks: () => ({ at: () => undefined, canView: false }) }));
vi.mock("@/components/map/TerminalsMap", () => ({ TerminalsMap: () => <div data-testid="map" /> }));
vi.mock("@/components/terminals/TerminalContainers", () => ({
  TerminalContainers: ({ terminalId }: { terminalId: string }) => <div>container tại {terminalId}</div>,
}));

const SITE = {
  id: "k1", name: "Cảng Cát Lái", code: "VNCLI", countryCode: "VN", type: "SEA_PORT", notes: "Cổng B", addressLine1: "Nguyễn Thị Định",
  addressLine2: "Cổng B", addressCity: "Thủ Đức", addressState: "TP.HCM", addressZipCode: "700000", latitude: 10.76, longitude: 106.78,
};
const open = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<TerminalShow />, { at: { path: "/terminals/show/:id", url: "/terminals/show/k1" }, lists: { terminals: [SITE] }, ...options });

describe("Trang kho bãi", () => {
  it("ghi thông tin, bản đồ và container; không có quyền xem xe thì không có dòng xe đang đỗ", async () => {
    await open();
    expect(await screen.findByRole("heading", { level: 2, name: "Cảng Cát Lái" })).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Thị Định, Cổng B, Thủ Đức, TP.HCM, 700000")).toBeInTheDocument();
    expect(screen.getByTestId("map")).toBeInTheDocument();
    expect(screen.getByText("container tại k1")).toBeInTheDocument();
    expect(screen.queryByText("Đang đỗ")).toBeNull();
    expect(await screen.findByRole("link", { name: /Sửa địa điểm/ })).toHaveAttribute("href", "/terminals/edit/k1");
  });

  it("không được sửa thì không có nút sửa", async () => {
    await open({ denied: ["terminals:edit"] });
    await screen.findByRole("heading", { level: 2, name: "Cảng Cát Lái" });
    expect(screen.queryByRole("link", { name: /Sửa địa điểm/ })).toBeNull();
  });

  it("bị từ chối thì hiện màn không có quyền, lỗi khác thì có nút thử lại", async () => {
    const failure = (statusCode: number) => new ApiHttpError({ code: "X", message: "", requestId: null, statusCode });
    const { unmount } = await open({ failures: { "terminals:show": failure(403) } });
    expect(await screen.findByText("Không có quyền truy cập")).toBeInTheDocument();
    unmount();
    await open({ failures: { "terminals:show": failure(500) } });
    expect(await screen.findByRole("button", { name: /Thử lại/ })).toBeInTheDocument();
  });
});
