import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DriverAttendancePage } from "@/pages/drivers/DriverAttendancePage";
import { setTestLocale } from "@/tests/testLocale";

const fixture = vi.hoisted(() => ({
  roles: ["ADMIN"] as string[],
  getOverview: vi.fn(),
  listDrivers: vi.fn(),
}));

vi.mock("@/api/drivers/driver-attendance.api", () => ({
  driverAttendanceApi: { getOverview: fixture.getOverview },
}));
vi.mock("@/api/drivers/driver-profile.api", () => ({
  driverProfileApi: { listDrivers: fixture.listDrivers },
}));
vi.mock("@/hooks/useCurrentUser", () => ({
  useCurrentUser: () => ({ data: { roles: fixture.roles }, isLoading: false }),
}));

const page = (items: unknown[]) => ({
  items, totalItems: items.length, totalPages: 1, currentPage: 1, pageSize: 20, hasNext: false,
});

const row = {
  driverId: "driver-1",
  driverName: "Nguyễn Văn A",
  totalShifts: 3,
  completedShifts: 2,
  activeShifts: 1,
  totalGrossMinutes: 1080,
  totalBreakMinutes: 60,
  totalNetWorkMinutes: 1020,
  totalRegularMinutes: 960,
  totalOvertimeMinutes: 60,
  activeShiftStatus: "OPEN",
  activeShiftCheckInAt: "2026-12-16T01:00:00Z",
};

const renderPage = () =>
  render(<MemoryRouter initialEntries={["/drivers/attendance"]}><DriverAttendancePage /></MemoryRouter>);

describe("DriverAttendancePage", () => {
  beforeEach(async () => {
    fixture.roles = ["ADMIN"];
    fixture.getOverview.mockReset().mockResolvedValue(page([row]));
    fixture.listDrivers.mockReset().mockResolvedValue(page([]));
    await setTestLocale("vi");
  });

  it("shows the team overview without any correction request review", async () => {
    renderPage();

    expect(await screen.findByRole("button", { name: "Nguyễn Văn A" })).toBeInTheDocument();
    expect(screen.getByText("Đang làm việc")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Trạng thái ca" })).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByText(/chờ duyệt/i)).not.toBeInTheDocument();
    expect(fixture.getOverview).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, timezone: "Asia/Ho_Chi_Minh" }),
      expect.any(AbortSignal),
    );
  });

  it("keeps the page closed to roles that cannot read attendance", async () => {
    fixture.roles = ["DRIVER"];
    renderPage();

    await waitFor(() => expect(screen.queryByRole("table")).not.toBeInTheDocument());
    expect(screen.queryByText("Nguyễn Văn A")).not.toBeInTheDocument();
  });
});
