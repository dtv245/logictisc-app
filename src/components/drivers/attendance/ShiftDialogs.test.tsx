import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { driverAttendanceApi } from "@/api/drivers/driver-attendance.api";
import { ShiftFormModal, VoidShiftModal } from "@/components/drivers/attendance/ShiftDialogs";
import { ApiHttpError } from "@/lib/httpError";
import { shiftFixture } from "@/tests/fixtures/driverRecords";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

vi.mock("@/api/drivers/driver-attendance.api", () => ({
  driverAttendanceApi: { createManualShift: vi.fn(), updateShift: vi.fn(), voidShift: vi.fn() },
}));

const saveButton = () => screen.getByRole("button", { name: "Lưu" });

const pickTime = (label: string, value: string) => {
  const input = screen.getByLabelText(label);
  fireEvent.mouseDown(input);
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
};

describe("ShiftFormModal", () => {
  beforeEach(() => vi.resetAllMocks());

  it("chưa ghi lý do thì không gửi", async () => {
    await renderWithRefine(<ShiftFormModal driverId="driver-1" onClose={vi.fn()} open shift={shiftFixture()} />);
    fireEvent.click(saveButton());

    expect(await screen.findByText("Nhập lý do.")).toBeInTheDocument();
    expect(driverAttendanceApi.updateShift).not.toHaveBeenCalled();
  });

  it("sửa ca: điền sẵn giờ Việt Nam, gửi kèm phiên bản và không gửi xe, chuyến trống", async () => {
    vi.mocked(driverAttendanceApi.updateShift).mockResolvedValue(shiftFixture());
    const onClose = vi.fn();
    await renderWithRefine(<ShiftFormModal driverId="driver-1" onClose={onClose} open shift={shiftFixture()} />);
    fillField(/Lý do/, "Sửa giờ ra ca");
    fireEvent.click(saveButton());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(driverAttendanceApi.updateShift).toHaveBeenCalledWith("driver-1", "shift-1", {
      breakMinutes: 30,
      checkInAt: "2026-12-16T08:00:00+07:00",
      checkInLocation: "Kho A",
      checkOutAt: "2026-12-16T16:00:00+07:00",
      checkOutLocation: "Kho B",
      expectedVersion: 3,
      note: "Ca cũ",
      reason: "Sửa giờ ra ca",
      timezone: "Asia/Ho_Chi_Minh",
      tripId: undefined,
      truckId: undefined,
    });
  });

  it("ghi ca mới: giờ ra phải sau giờ vào", async () => {
    vi.mocked(driverAttendanceApi.createManualShift).mockResolvedValue(shiftFixture());
    await renderWithRefine(<ShiftFormModal driverId="driver-1" onClose={vi.fn()} open />);
    fillField(/Lý do/, "Tài xế quên chấm");
    pickTime("Giờ vào ca", "16/12/2025 08:00");
    pickTime("Giờ ra ca", "16/12/2025 07:00");
    fireEvent.click(saveButton());
    expect(await screen.findByText("Giờ ra phải sau giờ vào.")).toBeInTheDocument();
    expect(driverAttendanceApi.createManualShift).not.toHaveBeenCalled();

    pickTime("Giờ ra ca", "16/12/2025 16:30");
    fireEvent.click(saveButton());
    await waitFor(() =>
      expect(driverAttendanceApi.createManualShift).toHaveBeenCalledWith("driver-1", expect.objectContaining({
        breakMinutes: 0,
        checkInAt: "2025-12-16T08:00:00+07:00",
        checkOutAt: "2025-12-16T16:30:00+07:00",
        reason: "Tài xế quên chấm",
      })),
    );
  });

  it("lưu lỗi thì giữ cửa sổ mở và nói rõ lý do", async () => {
    vi.mocked(driverAttendanceApi.updateShift).mockRejectedValue(
      new ApiHttpError({ code: "ATTENDANCE_SHIFT_OVERLAP", message: "Overlap", requestId: null, statusCode: 409 }),
    );
    const onClose = vi.fn();
    await renderWithRefine(<ShiftFormModal driverId="driver-1" onClose={onClose} open shift={shiftFixture()} />);
    fillField(/Lý do/, "Sửa giờ");
    fireEvent.click(saveButton());

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Lý do/)).toHaveValue("Sửa giờ");
  });

  describe("ghi giờ ra cho ca còn mở", () => {
    const openShift = shiftFixture({ checkOutAt: null, checkOutLocation: null, checkOutNote: null, status: "OPEN" });
    const suggestion = { checkOutAt: "2026-12-16T09:40:00Z", reason: "Quên chấm giờ ra, lấy theo giờ kết thúc chuyến 306" };
    const show = (onClose = vi.fn()) =>
      renderWithRefine(<ShiftFormModal driverId="driver-1" onClose={onClose} open shift={openShift} suggestion={suggestion} />);

    it("hủy ca cũ rồi ghi ca mới với giờ và lý do điền sẵn", async () => {
      vi.mocked(driverAttendanceApi.voidShift).mockResolvedValue(openShift);
      vi.mocked(driverAttendanceApi.createManualShift).mockResolvedValue(shiftFixture());
      const onClose = vi.fn();
      await show(onClose);
      fireEvent.click(saveButton());

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(driverAttendanceApi.voidShift).toHaveBeenCalledWith("driver-1", "shift-1", { reason: suggestion.reason });
      expect(driverAttendanceApi.createManualShift).toHaveBeenCalledWith("driver-1", expect.objectContaining({
        checkInAt: "2026-12-16T08:00:00+07:00", checkOutAt: "2026-12-16T16:40:00+07:00", reason: suggestion.reason,
      }));
      expect(driverAttendanceApi.updateShift).not.toHaveBeenCalled();
    });

    it("ca mới bị từ chối thì báo rõ, bấm lưu lần nữa không hủy ca cũ hai lần", async () => {
      vi.mocked(driverAttendanceApi.voidShift).mockResolvedValue(openShift);
      vi.mocked(driverAttendanceApi.createManualShift)
        .mockRejectedValueOnce(new ApiHttpError({ code: "ATTENDANCE_SHIFT_OVERLAP", message: "Overlap", requestId: null, statusCode: 409 }))
        .mockResolvedValue(shiftFixture());
      const onClose = vi.fn();
      await show(onClose);
      fireEvent.click(saveButton());
      expect(await screen.findByText(/Ca cũ đã hủy nhưng ca có giờ ra mới chưa ghi được/)).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();

      // Biểu tượng đang tải còn nằm lại trong nút vì jsdom không chạy hiệu ứng.
      fireEvent.click(screen.getByRole("button", { name: /Lưu$/ }));
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(driverAttendanceApi.voidShift).toHaveBeenCalledTimes(1);
      expect(driverAttendanceApi.createManualShift).toHaveBeenCalledTimes(2);
    });
  });

  it("ghi ca từ bảng cả đội thì phải chọn tài xế", async () => {
    await renderWithRefine(<ShiftFormModal onClose={vi.fn()} open />);
    fireEvent.click(saveButton());
    expect(await screen.findByText("Chọn tài xế.")).toBeInTheDocument();
    expect(driverAttendanceApi.createManualShift).not.toHaveBeenCalled();
  });

  it("L-11: hỏi xác nhận khi đóng hộp ca làm đang nhập dở", async () => {
    const onClose = vi.fn();
    await renderWithRefine(<ShiftFormModal driverId="driver-1" onClose={onClose} open />);
    fillField(/Lý do/, "Bổ sung ca");
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(await screen.findByText("Thay đổi bạn vừa nhập chưa được lưu. Đóng lại thì sẽ mất.")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Bỏ thay đổi" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});

describe("VoidShiftModal", () => {
  beforeEach(() => vi.resetAllMocks());

  it("hủy ca kèm lý do", async () => {
    vi.mocked(driverAttendanceApi.voidShift).mockResolvedValue(shiftFixture());
    await renderWithRefine(<VoidShiftModal driverId="driver-1" onClose={vi.fn()} open shift={shiftFixture()} />);
    fillField(/Lý do/, " Chấm nhầm người ");
    fireEvent.click(screen.getByRole("button", { name: "Hủy ca" }));

    await waitFor(() =>
      expect(driverAttendanceApi.voidShift).toHaveBeenCalledWith("driver-1", "shift-1", { reason: "Chấm nhầm người" }));
  });
});
