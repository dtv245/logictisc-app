import * as refineCore from "@refinedev/core";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoadEventsCard } from "@/components/loads/show/LoadEventsCard";
import type { LoadEventView } from "@/types/loads/loads.types";

vi.mock("@refinedev/core", () => ({ useCustom: vi.fn() }));

const refetch = vi.fn();
const answer = (over: { error?: unknown; events?: LoadEventView[]; isLoading?: boolean }) =>
  vi.mocked(refineCore.useCustom).mockReturnValue({
    data: over.events ? { data: { loadId: "load-101", loadNumber: "5001", currentStatus: "IN_TRANSIT", events: over.events } } : undefined,
    error: over.error ?? null,
    isError: Boolean(over.error),
    isLoading: over.isLoading ?? false,
    refetch,
  } as unknown as ReturnType<typeof refineCore.useCustom>);

describe("LoadEventsCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists what happened, newest first, with the note, the source and the status afterwards", () => {
    answer({
      events: [
        { id: "e1", loadId: "load-101", eventType: "DISPATCHED", newStatus: "DISPATCHED", occurredAt: "2026-10-04T08:00:00Z", source: "DISPATCHER" },
        { id: "e2", loadId: "load-101", eventType: "PICKED_UP", newStatus: "IN_TRANSIT", occurredAt: "2026-10-04T09:30:00Z", source: "DRIVER", note: "Đã ký nhận đủ hàng" },
      ],
    });
    render(<LoadEventsCard loadId="load-101" />);

    const rows = screen.getAllByRole("row").filter((row) => within(row).queryAllByRole("cell").length > 0);
    expect(rows[0]).toHaveTextContent("Lấy hàng xong");
    expect(rows[0]).toHaveTextContent("Đã ký nhận đủ hàng");
    expect(rows[0]).toHaveTextContent("Tài xế");
    expect(rows[0]).toHaveTextContent("Đang vận chuyển");
    expect(rows[1]).toHaveTextContent("Phát lệnh");
  });

  it("keeps an unknown event type and source as the backend wrote them", () => {
    answer({ events: [{ id: "e1", loadId: "load-101", eventType: "SEAL_CHECKED", occurredAt: "2026-10-04T08:00:00Z", source: "SCANNER" }] });
    render(<LoadEventsCard loadId="load-101" />);
    expect(screen.getByText("SEAL_CHECKED")).toBeInTheDocument();
    expect(screen.getByText("SCANNER")).toBeInTheDocument();
  });

  it("says so when nothing has been recorded", () => {
    answer({ events: [] });
    render(<LoadEventsCard loadId="load-101" />);
    expect(screen.getByText("Chưa có việc nào được ghi lại")).toBeInTheDocument();
  });

  it("offers retry when the log cannot be read", () => {
    answer({ error: { message: "Timeline service unavailable" } });
    render(<LoadEventsCard loadId="load-101" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Timeline service unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(refetch).toHaveBeenCalled();
  });
});
