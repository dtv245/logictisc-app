import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  DriverDirectoryItem,
  DriverProfileSummaryView,
} from "@/types/drivers/driver-profile.types";
import { ApiHttpError } from "@/lib/httpError";

const harness = vi.hoisted(() => ({
  roles: ["ADMIN"] as string[],
  driver: {
    data: undefined as DriverDirectoryItem | undefined,
    isLoading: false,
    error: undefined as unknown,
    reload: vi.fn(),
  },
  summary: {
    data: undefined as DriverProfileSummaryView | undefined,
    loading: false,
    error: undefined as unknown,
    reload: vi.fn(),
  },
}));

vi.mock("@/hooks/useCurrentUser", () => ({
  useCurrentUser: () => ({ data: { roles: harness.roles }, isLoading: false }),
}));

vi.mock("@/hooks/drivers/useDriver", () => ({
  useDriver: () => harness.driver,
}));

vi.mock("@/hooks/drivers/useDriverProfileRequest", () => ({
  useDriverProfileRequest: () => harness.summary,
}));

vi.mock("@/components/drivers/profile/DriverProfileSection", () => ({
  DriverProfileSection: ({ definition }: { definition: { key: string } }) => (
    <div data-testid={`profile-section-${definition.key}`}>Section {definition.key}</div>
  ),
}));

vi.mock("@/components/drivers/profile/DriverTripsTab", () => ({
  DriverTripsTab: () => <div data-testid="driver-trips-tab">Trip history</div>,
}));

import { DriverDetailPage } from "@/pages/drivers/DriverDetailPage";

const sampleDriver: DriverDirectoryItem = {
  id: "7468d04a-5c59-52d0-8d54-ba13b3bea8af",
  email: "nguyenvanan@example.com",
  firstName: "Nguyễn",
  lastName: "Văn An",
  phoneNumber: "0901234567",
  salaryType: "PER_MILE",
  status: "ACTIVE",
  joinedDate: "2024-01-15",
  roleId: "role-1",
  roleName: "DRIVER",
  salaryAmount: 18_500_000,
  salaryCurrency: "VND",
  addressLine1: "123 Lê Lợi",
  addressLine2: null,
  addressCity: "TP. Hồ Chí Minh",
  addressState: null,
  addressZipCode: "700000",
  addressCountry: "Việt Nam",
};

const futureDateIn10Days = new Date(Date.now() + 10 * 86_400_000)
  .toISOString()
  .slice(0, 10);

const sampleSummary: DriverProfileSummaryView = {
  driverId: sampleDriver.id,
  counts: {
    personalProfiles: 1,
    licenses: 1,
    healthChecks: 2,
    certifications: 1,
    emergencyContacts: 1,
    contracts: 1,
    insurances: 1,
    dependents: 0,
    bankAccounts: 1,
    operationalStatuses: 1,
    violations: 0,
    accidents: 0,
    documents: 4,
  },
  license: { hasActiveRecord: true, expiryStatus: "EXPIRING_SOON" },
  healthCheck: { hasActiveRecord: true, expiryStatus: "VALID" },
  contract: { hasActiveRecord: true, expiryStatus: "VALID" },
  healthInsurance: { hasActiveRecord: true, expiryStatus: "VALID" },
  upcomingExpirations: [
    {
      itemId: "lic-1",
      driverId: sampleDriver.id,
      driverName: "Nguyễn Văn An",
      type: "LICENSE",
      itemName: "Bằng lái hạng FC",
      expiryDate: futureDateIn10Days,
      daysUntilExpiry: 10,
      expiryStatus: "EXPIRING_SOON",
    },
  ],
  upcomingExpirationsTruncated: false,
};

const renderPage = (path = `/drivers/show/${sampleDriver.id}`) =>
  render(
    <MemoryRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      initialEntries={[path]}
    >
      <Routes>
        <Route element={<DriverDetailPage />} path="/drivers/show/:id" />
      </Routes>
    </MemoryRouter>,
  );

describe("DriverDetailPage", () => {
  beforeEach(() => {
    harness.roles = ["ADMIN"];
    harness.driver = {
      data: sampleDriver,
      isLoading: false,
      error: undefined,
      reload: vi.fn(),
    };
    harness.summary = {
      data: sampleSummary,
      loading: false,
      error: undefined,
      reload: vi.fn(),
    };
  });

  it("renders Vietnamese labels, compliance KPIs, expiry alert, and overview cleanly", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Nguyễn Văn An");
    expect(screen.getByText("Đang làm việc")).toBeInTheDocument();
    expect(screen.getAllByText("Tài xế").length).toBeGreaterThan(0);
    expect(screen.getByText("Theo quãng đường (dặm)")).toBeInTheDocument();
    expect(screen.getByText("Sắp hết hạn")).toBeInTheDocument();
    expect(screen.getAllByText("Còn hiệu lực").length).toBeGreaterThan(0);
    expect(screen.getByText("An toàn tốt")).toBeInTheDocument();
    expect(screen.getByText("Bằng lái hạng FC")).toBeInTheDocument();
    expect(screen.getByText(/Còn 10 ngày/)).toBeInTheDocument();
    expect(screen.queryByText("PER_MILE")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gán xe/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Nhắn tin/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Kiểm tra giấy tờ" }));
    expect(screen.getByTestId("profile-section-licenses")).toBeInTheDocument();
  });

  it("opens the trip-history tab from the driver's tab query parameter", () => {
    renderPage(`/drivers/show/${sampleDriver.id}?tab=trips`);
    expect(screen.getByTestId("driver-trips-tab")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Chuyến đi/ })).toHaveAttribute("aria-selected", "true");
  });

  it("renders 403 when user lacks ADMIN/DISPATCHER role", () => {
    harness.roles = ["DRIVER"];
    renderPage();

    expect(screen.getByText("Bạn không có quyền xem hồ sơ tài xế")).toBeInTheDocument();
  });

  it("renders 404 when backend returns not found", () => {
    harness.driver = {
      data: undefined,
      isLoading: false,
      error: new ApiHttpError({
        statusCode: 404,
        code: "NOT_FOUND",
        message: "Not found",
        requestId: "req-404",
      }),
      reload: vi.fn(),
    };
    renderPage();

    expect(screen.getByText("Không tìm thấy tài xế")).toBeInTheDocument();
  });
});
