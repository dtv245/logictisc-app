import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiHttpError } from "@/lib/httpError";
import { TerminalCreate } from "@/pages/terminals/create";
import { TerminalList } from "@/pages/terminals/list";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const parked = vi.hoisted(() => ({ at: vi.fn(), canView: true }));
vi.mock("@/hooks/terminals/useParkedTrucks", () => ({ useParkedTrucks: () => parked }));
vi.mock("@/components/map/TerminalsMap", () => ({
  TerminalsMap: ({ onSelect, terminals }: { onSelect: (id: string) => void; terminals: { id: string; name: string }[] }) => (
    <ul data-testid="map">
      {terminals.map(({ id, name }) => <li key={id}><button onClick={() => onSelect(id)} type="button">{`dấu ${name}`}</button></li>)}
    </ul>
  ),
}));

const SITES = [
  { id: "k1", name: "Sóng Thần", code: "VNSTN", countryCode: "VN", type: "INLAND_DEPOT", notes: "Bãi xe, trả xe cuối ngày", addressLine1: "KCN Sóng Thần 1", addressCity: "Dĩ An", latitude: 10.897, longitude: 106.746, workingHoursOpen: "06:00:00", workingHoursClose: "22:00:00" },
  { id: "k2", name: "Cảng Cát Lái", code: "VNCLI", countryCode: "VN", type: "SEA_PORT", addressLine1: "", addressCity: "", latitude: null, longitude: null, workingHoursOpen: null, workingHoursClose: null },
];

const open = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<TerminalList />, { at: { path: "/terminals", url: "/terminals" }, lists: { terminals: SITES }, ...options });

describe("Danh sách kho bãi", () => {
  beforeEach(() => {
    parked.canView = true;
    parked.at.mockImplementation((id: string) => (id === "k1" ? [{ id: "t1", licensePlate: "51C-290.45", number: "51C-290.45" }] : undefined));
  });

  it("đánh số từng địa điểm, ghi giờ mở cửa và số xe đang đỗ; bản đồ nhận đúng các dòng đang hiện", async () => {
    await open();
    const first = (await screen.findByRole("link", { name: "Sóng Thần" })).closest("tr") as HTMLElement;
    for (const text of ["1", "Bãi xe, trả xe cuối ngày", "VNSTN", "Kho nội địa", "KCN Sóng Thần 1, Dĩ An", "06:00 đến 22:00", "1 xe"]) {
      expect(within(first).getByText(text)).toBeInTheDocument();
    }
    // Chưa có giờ, địa chỉ hay tọa độ thì để gạch, không ghi 0 xe.
    const second = screen.getByRole("link", { name: "Cảng Cát Lái" }).closest("tr") as HTMLElement;
    expect(within(second).getAllByText("—")).toHaveLength(3);
    expect(within(screen.getByTestId("map")).getAllByRole("button")).toHaveLength(2);
  });

  it("bấm dấu trên bản đồ thì mở ngăn chi tiết có biển số xe đang đỗ", async () => {
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "dấu Sóng Thần" }));

    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByRole("link", { name: "51C-290.45" })).toHaveAttribute("href", "/trucks/show/t1");
    expect(within(drawer).getByText("10,8970; 106,7460")).toBeInTheDocument();
    expect(within(drawer).getByText("Việt Nam")).toBeInTheDocument();
    expect(await within(drawer).findByRole("link", { name: "Sửa địa điểm" })).toHaveAttribute("href", "/terminals/edit/k1");
  });

  it("địa điểm thiếu tọa độ thì ngăn chi tiết nói rõ", async () => {
    await open({ at: { path: "/terminals", url: "/terminals?view=k2" } });
    expect(await screen.findByText(/chưa có tọa độ nên chưa hiện trên bản đồ/)).toBeInTheDocument();
  });

  it("lọc theo loại gửi đúng giá trị backend nhận", async () => {
    const { getList } = await open();
    await screen.findByRole("link", { name: "Sóng Thần" });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Loại" }));
    fireEvent.click(await screen.findByTitle("Cảng biển"));
    await waitFor(() =>
      expect(getList).toHaveBeenLastCalledWith(
        expect.objectContaining({ filters: expect.arrayContaining([expect.objectContaining({ field: "type", value: "SEA_PORT" })]) }),
      ));
  });

  it("tải lỗi thì có nút thử lại", async () => {
    const broken = new ApiHttpError({ code: "INTERNAL_ERROR", message: "", requestId: null, statusCode: 500 });
    await open({ failures: { "terminals:list": broken } });
    expect(await screen.findByRole("button", { name: /Thử lại/ })).toBeInTheDocument();
  });
});

describe("Thêm địa điểm", () => {
  it("trang thêm dùng form địa điểm, mặc định Việt Nam", async () => {
    await renderWithRefine(<TerminalCreate />, { at: { path: "/terminals/create", url: "/terminals/create" } });
    expect(await screen.findByRole("heading", { level: 2, name: "Thêm địa điểm" })).toBeInTheDocument();
    expect(screen.getByLabelText("Tên địa điểm")).toHaveValue("");
    await waitFor(() => expect(screen.getByLabelText("Quốc gia")).toHaveValue("Việt Nam"));
  });
});
