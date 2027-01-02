import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App, ConfigProvider } from "antd";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadExceptionsCard } from "@/components/loads/show/LoadExceptionsCard";
import type { LoadExceptionView } from "@/types/loads/loadTracking.types";

const state = vi.hoisted(() => ({
  canEdit: true,
  items: [] as LoadExceptionView[],
  resolve: vi.fn(),
  refetch: vi.fn(),
}));

vi.mock("@/components/loads/useCanEditLoad", () => ({ useCanEditLoad: () => state.canEdit }));
vi.mock("@/hooks/loads/useLoadTracking", () => ({
  useLoadExceptions: () => ({
    error: null,
    isError: false,
    isSaving: false,
    items: state.items,
    refetch: state.refetch,
    report: vi.fn(),
    resolve: state.resolve,
  }),
}));

const renderCard = () =>
  render(
    <ConfigProvider theme={{ token: { motion: false } }}>
      <App>
        <LoadExceptionsCard loadId="load-1" />
      </App>
    </ConfigProvider>,
  );

describe("LoadExceptionsCard", () => {
  beforeEach(() => {
    state.canEdit = true;
    state.resolve.mockReset();
    state.items = [
      {
        id: "exc-1",
        loadId: "load-1",
        type: "DELAY",
        reason: "Tắc đường QL1A",
        createdAt: "2026-12-20T08:00:00Z",
        occurredAt: "2026-12-20T08:00:00Z",
        reportedByName: "Nguyễn Văn A",
        resolved: false,
        resolution: null,
        resolvedAt: null,
      },
    ];
  });

  it("validates required resolution and saves resolved exception via API", async () => {
    state.resolve.mockResolvedValueOnce(undefined);
    renderCard();

    fireEvent.click(screen.getByTestId("load-exception-resolve-exc-1"));
    const dialog = await screen.findByRole("dialog");

    fireEvent.click(within(dialog).getByRole("button", { name: /Đã xử lý|Xử lý xong|Resolve/i }));
    expect(state.resolve).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "Đã chuyển tuyến cao tốc" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Đã xử lý|Xử lý xong|Resolve/i }));

    await waitFor(() =>
      expect(state.resolve).toHaveBeenCalledWith("exc-1", "Đã chuyển tuyến cao tốc"),
    );
  });
});
