import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => ({
  state: {
    currentShift: null as unknown,
    currentLoading: false,
    currentError: undefined as unknown,
    timeline: undefined as unknown,
    timelineLoading: false,
    timelineError: undefined as unknown,
    reload: vi.fn(),
    mutating: false,
    mutationError: undefined as unknown,
    clearMutationError: vi.fn(),
    checkIn: vi.fn(),
    startBreak: vi.fn(),
    endBreak: vi.fn(),
    checkOut: vi.fn(),
    submitAdjustment: vi.fn(),
  },
}));

vi.mock("@/hooks/drivers/useMyDriverAttendance", () => ({
  useMyDriverAttendance: () => harness.state,
}));

import { DriverSelfAttendancePanel } from "@/components/drivers/attendance/DriverSelfAttendancePanel";

const activeShift = (status: "OPEN" | "ON_BREAK") => ({
  id: "shift-1",
  driverId: "driver-1",
  workDate: "2026-12-16",
  status,
  source: "DRIVER_SELF",
  checkInAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  checkInLatitude: null,
  checkInLongitude: null,
  checkInLocation: null,
  checkInNote: null,
  checkOutAt: null,
  checkOutLatitude: null,
  checkOutLongitude: null,
  checkOutLocation: null,
  checkOutNote: null,
  truckId: null,
  truckNumber: null,
  tripId: null,
  grossMinutes: 0,
  breakMinutes: 0,
  netWorkMinutes: 0,
  regularMinutes: 0,
  overtimeMinutes: 0,
  standardShiftMinutes: 480,
  elapsedMinutes: 60,
  isAdjusted: false,
  version: 1,
  breaks: status === "ON_BREAK"
    ? [{
        id: "break-1",
        breakType: "MEAL",
        startedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        endedAt: null,
        durationMinutes: null,
        latitude: null,
        longitude: null,
        note: null,
        open: true,
      }]
    : [],
  adjustments: [],
});

describe("DriverSelfAttendancePanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    harness.state = {
      currentShift: null,
      currentLoading: false,
      currentError: undefined,
      timeline: undefined,
      timelineLoading: false,
      timelineError: undefined,
      reload: vi.fn(),
      mutating: false,
      mutationError: undefined,
      clearMutationError: vi.fn(),
      checkIn: vi.fn().mockResolvedValue({}),
      startBreak: vi.fn().mockResolvedValue({}),
      endBreak: vi.fn().mockResolvedValue({}),
      checkOut: vi.fn().mockResolvedValue({}),
      submitAdjustment: vi.fn().mockResolvedValue({}),
    };
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: undefined,
    });
  });

  it("starts a shift with the quick note and timezone", async () => {
    render(<DriverSelfAttendancePanel />);
    expect(screen.getByText("Bạn chưa vào ca")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Ghi chú"), { target: { value: "Bắt đầu sớm" } });
    fireEvent.click(screen.getByRole("button", { name: /Bắt đầu ca/ }));

    await waitFor(() => {
      expect(harness.state.checkIn).toHaveBeenCalledWith({
        note: "Bắt đầu sớm",
        timezone: "Asia/Ho_Chi_Minh",
      });
    });
  });

  it("offers end-break and check-out actions while on break", async () => {
    harness.state = { ...harness.state, currentShift: activeShift("ON_BREAK") };
    render(<DriverSelfAttendancePanel />);
    expect(screen.getByText("Đang nghỉ giữa ca")).toBeInTheDocument();
    expect(screen.getByTestId("attendance-live-timer")).toBeInTheDocument();
    expect(screen.getByText(/Đang nghỉ từ/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Tiếp tục ca/ }));
    await waitFor(() => expect(harness.state.endBreak).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole("button", { name: /Kết thúc ca/ }));
    await waitFor(() => expect(harness.state.checkOut).toHaveBeenCalledTimes(1));
  });

  it("offers start-break and check-out actions while working", async () => {
    harness.state = { ...harness.state, currentShift: activeShift("OPEN") };
    render(<DriverSelfAttendancePanel />);
    expect(screen.getByText("Đang làm việc")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Nghỉ giữa ca/ }));
    await waitFor(() => {
      expect(harness.state.startBreak).toHaveBeenCalledWith({ breakType: "MEAL" });
    });
  });
});
