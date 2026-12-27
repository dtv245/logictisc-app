import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TruckList } from "@/pages/trucks/list";
import { renderWithRefine, type RenderWithRefineOptions } from "@/tests/fixtures/renderWithRefine";

const TRUCKS = [
  { id: "t1", number: "TRK-01", licensePlate: "51C-482.16", type: "BOX_TRUCK", status: "AVAILABLE", make: "Hino", model: "FC", year: 2022, vehicleCapacity: 8000, mainDriverName: "Nguyễn Văn An" },
  { id: "t2", number: "TRK-02", licensePlate: null, type: "FLATBED", status: "MAINTENANCE", vehicleCapacity: null, mainDriverName: null },
];

const open = (options: RenderWithRefineOptions = {}) =>
  renderWithRefine(<TruckList />, { at: { path: "/trucks", url: "/trucks" }, lists: { trucks: TRUCKS }, ...options });
type ListCalls = { mock: { calls: { filters?: unknown[]; resource: string }[][] } };
const lastTruckFilters = (getList: ListCalls) =>
  getList.mock.calls.map(([call]) => call).filter(({ resource }) => resource === "trucks").at(-1)?.filters;

describe("Danh sách xe", () => {
  it("mỗi xe một dòng: biển số, thùng, tài xế, vị trí và tình trạng", async () => {
    await open();

    const first = (await screen.findByText("51C-482.16")).closest("tr") as HTMLElement;
    expect(within(first).getByText("Hino FC 2022")).toBeInTheDocument();
    expect(within(first).getByText("Thùng kín 8 tấn")).toBeInTheDocument();
    expect(within(first).getByText("Nguyễn Văn An")).toBeInTheDocument();
    expect(within(first).getByText("Sẵn sàng")).toBeInTheDocument();
    // Xe chưa có biển số thì ghi số hiệu.
    const second = screen.getByText("TRK-02").closest("tr") as HTMLElement;
    expect(within(second).getByText("Chưa có tài xế")).toBeInTheDocument();
    expect(within(second).getByText("Chưa có vị trí")).toBeInTheDocument();
  });

  it("chọn tab tình trạng thì hỏi lại backend theo tình trạng đó", async () => {
    const { getList } = await open();
    await screen.findByText("51C-482.16");

    fireEvent.click(screen.getByRole("tab", { name: "Bảo dưỡng" }));

    await waitFor(() =>
      expect(lastTruckFilters(getList as unknown as ListCalls)).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: "status", value: "MAINTENANCE" })]),
      ),
    );
  });

  it("chỉ hiện nút Thêm xe và lối sang bản đồ cho người có quyền", async () => {
    const { unmount } = await open();
    expect(await screen.findByRole("button", { name: /Thêm xe/ })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Xem trên bản đồ/ })).toHaveAttribute("href", "/tms/live-tracking");
    unmount();

    await open({ canCreate: false, denied: ["loads:list"] });
    await screen.findByText("51C-482.16");
    expect(screen.queryByRole("button", { name: /Thêm xe/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Xem trên bản đồ/ })).toBeNull();
  });
});
