import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AttendanceManualShiftModal } from "@/components/drivers/attendance/AttendanceManualShiftModal";
import type { AttendanceShiftView } from "@/types/drivers/driver-attendance.types";

const editShiftFixture = (): AttendanceShiftView => ({
  id: "shift-1",
  driverId: "driver-1",
  workDate: "2026-12-16",
  status: "COMPLETED",
  source: "ADMIN_MANUAL",
  checkInAt: "2026-12-16T01:00:00Z",
  checkInLatitude: null,
  checkInLongitude: null,
  checkInLocation: "Kho A",
  checkInNote: null,
  checkOutAt: "2026-12-16T09:00:00Z",
  checkOutLatitude: null,
  checkOutLongitude: null,
  checkOutLocation: "Kho B",
  checkOutNote: "Ca cũ",
  truckId: null,
  truckNumber: null,
  tripId: null,
  grossMinutes: 480,
  breakMinutes: 30,
  netWorkMinutes: 450,
  regularMinutes: 450,
  overtimeMinutes: 0,
  standardShiftMinutes: 480,
  elapsedMinutes: null,
  isAdjusted: false,
  version: 3,
  breaks: [],
  adjustments: [],
});

describe("AttendanceManualShiftModal", () => {
  it("requires a reason before submitting a manual shift", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AttendanceManualShiftModal
        mode="create"
        open
        onCancel={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await screen.findByText("Vui lòng nhập lý do")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText("Bắt buộc để lưu lịch sử điều chỉnh"), {
      target: { value: "Tài xế báo trùng ca" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
        reason: "Tài xế báo trùng ca",
        timezone: "Asia/Ho_Chi_Minh",
        breakMinutes: 0,
      }));
    });
    expect(onSubmit.mock.calls[0][0].checkInAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/);
  });

  it("prefills an edited shift and sends its expected version", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AttendanceManualShiftModal
        mode="edit"
        open
        shift={editShiftFixture()}
        onCancel={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Bắt buộc để lưu lịch sử điều chỉnh"), {
      target: { value: "Sửa giờ ra ca" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
        expectedVersion: 3,
        breakMinutes: 30,
        checkInAt: "2026-12-16T08:00:00+07:00",
        checkOutAt: "2026-12-16T16:00:00+07:00",
        reason: "Sửa giờ ra ca",
      }));
    });
  });
});
