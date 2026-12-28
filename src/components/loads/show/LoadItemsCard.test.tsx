import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadItemsCard } from "@/components/loads/show/LoadItemsCard";
import type { Load } from "@/types/loads/load.types";
import type { LoadItemsView } from "@/types/loads/loadItems.types";

const state = vi.hoisted(() => ({
  canEdit: true,
  data: undefined as LoadItemsView | undefined,
  isError: false,
  replaceItems: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock("@refinedev/core", () => ({ useCan: () => ({ data: { can: state.canEdit } }) }));
vi.mock("@/hooks/loads/useLoadItems", () => ({
  useLoadItems: () => ({
    data: state.data,
    isLoading: false,
    isError: state.isError,
    error: state.isError ? { message: "Máy chủ lỗi" } : null,
    refetch: state.refetch,
    isSaving: false,
    replaceItems: state.replaceItems,
  }),
}));

const load = (over: Partial<Load> = {}) => ({ id: "101", status: "PLANNED", weightLbs: 2204.62, volumeCuft: null, ...over }) as unknown as Load;
const renderCard = (over?: Partial<Load>) =>
  render(
    <StrictMode>
      <ConfigProvider theme={{ token: { motion: false } }}>
        <App><LoadItemsCard load={load(over)} /></App>
      </ConfigProvider>
    </StrictMode>,
  );

describe("LoadItemsCard", () => {
  beforeEach(() => {
    state.canEdit = true;
    state.isError = false;
    state.replaceItems.mockReset();
    state.data = {
      loadId: "101",
      items: [{ id: "i1", lineNo: 1, description: "Gạo ST25", sku: "SKU-1", quantity: 20, unit: "BAG", weightLbs: 1102.31, volumeCuft: null }],
      totalWeightLbs: 1102.31,
      totalVolumeCuft: null,
      loadWeightLbs: 2204.62,
      loadVolumeCuft: null,
    };
  });

  it("lists cargo lines in kg with a total row", () => {
    renderCard();
    const card = screen.getByTestId("load-items-card");
    expect(within(card).getByText("Gạo ST25")).toBeInTheDocument();
    expect(within(card).getAllByText(/500 kg/).length).toBeGreaterThanOrEqual(2);
    expect(within(card).getByTestId("load-items-edit")).toBeInTheDocument();
  });

  it("shows an empty state and hides editing for delivered loads", () => {
    state.data = { ...state.data!, items: [], totalWeightLbs: null };
    renderCard({ status: "DELIVERED" } as Partial<Load>);
    expect(screen.queryByTestId("load-items-edit")).not.toBeInTheDocument();
  });

  it("hides editing without edit permission and offers retry on error", () => {
    state.canEdit = false;
    state.isError = true;
    renderCard();
    expect(screen.queryByTestId("load-items-edit")).not.toBeInTheDocument();
    expect(screen.getByText("Máy chủ lỗi")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /thử lại|retry/i }));
    expect(state.refetch).toHaveBeenCalled();
  });

  it("saves edited lines converted back to lbs and shows the API error inline", async () => {
    state.replaceItems.mockRejectedValueOnce({ message: "Tổng trọng lượng các dòng hàng không khớp" });
    renderCard();
    fireEvent.click(screen.getByTestId("load-items-edit"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /lưu|save/i }));
    await waitFor(() => expect(state.replaceItems).toHaveBeenCalledTimes(1));
    const [items] = state.replaceItems.mock.calls[0];
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ description: "Gạo ST25", sku: "SKU-1", quantity: 20, unit: "BAG" });
    expect(items[0].weightLbs).toBeCloseTo(1102.31, 1);
    expect(await screen.findByTestId("load-items-save-error")).toHaveTextContent("không khớp");
  });

  it("L-01: keeps existing 2 lines when opening editor, adding a 3rd line sends all 3 in PUT", async () => {
    state.data = {
      loadId: "101",
      items: [
        { id: "i1", lineNo: 1, description: "Gạo ST25", sku: "SKU-1", quantity: 10, unit: "BAG", weightLbs: 1102.31, volumeCuft: null },
        { id: "i2", lineNo: 2, description: "Cà phê", sku: "SKU-2", quantity: 5, unit: "PALLET", weightLbs: 440.92, volumeCuft: null },
      ],
      totalWeightLbs: 1543.23,
      totalVolumeCuft: null,
      loadWeightLbs: 2204.62,
      loadVolumeCuft: null,
    };
    state.replaceItems.mockResolvedValueOnce(undefined);
    renderCard();

    fireEvent.click(screen.getByTestId("load-items-edit"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByTestId("load-item-row-0")).toBeInTheDocument();
    expect(within(dialog).getByTestId("load-item-row-1")).toBeInTheDocument();
    expect(within(dialog).getByDisplayValue("Gạo ST25")).toBeInTheDocument();
    expect(within(dialog).getByDisplayValue("Cà phê")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByTestId("load-item-add"));
    const thirdRow = await within(dialog).findByTestId("load-item-row-2");
    fireEvent.change(within(thirdRow).getByPlaceholderText(/mô tả|description|tên hàng/i), {
      target: { value: "Đường" },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /lưu|save/i }));
    await waitFor(() => expect(state.replaceItems).toHaveBeenCalledTimes(1));
    const [saved] = state.replaceItems.mock.calls[0];
    expect(saved).toHaveLength(3);
    expect(saved.map((item: { description: string }) => item.description)).toEqual([
      "Gạo ST25",
      "Cà phê",
      "Đường",
    ]);
  });

  it("L-01: cancelling edits and reopening still shows the server items", async () => {
    state.data = {
      loadId: "101",
      items: [
        { id: "i1", lineNo: 1, description: "Gạo ST25", sku: "SKU-1", quantity: 10, unit: "BAG", weightLbs: 1102.31, volumeCuft: null },
        { id: "i2", lineNo: 2, description: "Cà phê", sku: "SKU-2", quantity: 5, unit: "PALLET", weightLbs: 440.92, volumeCuft: null },
      ],
      totalWeightLbs: 1543.23,
      totalVolumeCuft: null,
      loadWeightLbs: 2204.62,
      loadVolumeCuft: null,
    };
    renderCard();

    fireEvent.click(screen.getByTestId("load-items-edit"));
    const firstDialog = await screen.findByRole("dialog");
    fireEvent.change(within(firstDialog).getByDisplayValue("Gạo ST25"), {
      target: { value: "Đã sửa tạm" },
    });
    fireEvent.click(within(firstDialog).getByRole("button", { name: /hủy|cancel/i }));
    await screen.findByText("Thay đổi bạn vừa nhập chưa được lưu. Đóng lại thì sẽ mất.");
    fireEvent.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getByTestId("load-items-edit"));
    const secondDialog = await screen.findByRole("dialog");
    expect(within(secondDialog).getByDisplayValue("Gạo ST25")).toBeInTheDocument();
    expect(within(secondDialog).getByDisplayValue("Cà phê")).toBeInTheDocument();
    expect(within(secondDialog).queryByDisplayValue("Đã sửa tạm")).not.toBeInTheDocument();
  });

  it("L-13: shows human-readable quantity validation error instead of '0,quantity'", async () => {
    renderCard();
    fireEvent.click(screen.getByTestId("load-items-edit"));
    const dialog = await screen.findByRole("dialog");
    const quantityInput = within(dialog).getByLabelText("Số lượng");
    fireEvent.change(quantityInput, { target: { value: "" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /lưu|save/i }));

    expect(await within(dialog).findByText("Nhập số lượng")).toBeInTheDocument();
    expect(within(dialog).queryByText(/0,quantity/)).not.toBeInTheDocument();
    expect(state.replaceItems).not.toHaveBeenCalled();
  });
});
