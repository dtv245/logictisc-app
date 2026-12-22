import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "antd";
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
const renderCard = (over?: Partial<Load>) => render(<App><LoadItemsCard load={load(over)} /></App>);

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
});
