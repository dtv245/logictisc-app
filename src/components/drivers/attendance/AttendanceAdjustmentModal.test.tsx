import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AttendanceAdjustmentModal } from "@/components/drivers/attendance/AttendanceAdjustmentModal";
import type { AttendanceAdjustmentView } from "@/types/drivers/driver-attendance.types";

const adjustmentFixture = (): AttendanceAdjustmentView => ({
  id: "adjustment-1",
  shiftId: "shift-1",
  driverId: "driver-1",
  driverName: "Nguyễn Văn A",
  shiftWorkDate: "2026-12-16",
  requestType: "EDIT_TIME",
  status: "PENDING",
  previousCheckInAt: "2026-12-16T01:00:00Z",
  previousCheckOutAt: "2026-12-16T09:00:00Z",
  previousBreakMinutes: 60,
  requestedCheckInAt: "2026-12-16T01:15:00Z",
  requestedCheckOutAt: "2026-12-16T09:15:00Z",
  requestedBreakMinutes: 45,
  reason: "Quên check-out",
  requestedBy: "driver-1",
  requestedAt: "2026-12-16T10:00:00Z",
  reviewedBy: null,
  reviewedAt: null,
  reviewNote: null,
  createdAt: "2026-12-16T10:00:00Z",
});

describe("AttendanceAdjustmentModal", () => {
  it("shows the comparison and approves or rejects with the required note", async () => {
    const onApprove = vi.fn().mockResolvedValue(undefined);
    const onReject = vi.fn().mockResolvedValue(undefined);
    render(
      <AttendanceAdjustmentModal
        adjustment={adjustmentFixture()}
        open
        onApprove={onApprove}
        onCancel={vi.fn()}
        onReject={onReject}
      />,
    );

    expect(screen.getByText("Nguyễn Văn A")).toBeInTheDocument();
    expect(screen.getByText("Quên check-out")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Duyệt" }));
    await waitFor(() => expect(onApprove).toHaveBeenCalledWith({}));

    fireEvent.click(screen.getByRole("button", { name: "Từ chối" }));
    expect(await screen.findByText("Vui lòng nhập ghi chú khi từ chối.")).toBeInTheDocument();
    expect(onReject).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText("Bắt buộc khi từ chối; tùy chọn khi duyệt"), {
      target: { value: "Sai giờ" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Từ chối" }));
    await waitFor(() => expect(onReject).toHaveBeenCalledWith({ reviewNote: "Sai giờ" }));
  });
});
