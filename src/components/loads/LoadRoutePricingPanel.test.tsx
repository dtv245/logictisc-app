import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form } from "antd";
import { describe, expect, it, vi } from "vitest";

import { LoadRoutePricingPanel } from "@/components/loads/LoadRoutePricingPanel";

vi.mock("@/hooks/useRouteEstimate", () => ({
  useRouteEstimate: vi.fn(() => ({
    estimate: { distanceMiles: 100, durationMinutes: 120 },
    isLoading: false,
    isError: false,
  })),
}));

const renderWithQuery = (ui: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
};

describe("LoadRoutePricingPanel", () => {
  it("tự ước lượng quãng đường (km/m) và tính giá cước theo gói dịch vụ khách chọn", async () => {
    let capturedForm: ReturnType<typeof Form.useForm>[0] | null = null;

    function Harness() {
      const [form] = Form.useForm();
      capturedForm = form;
      return (
        <Form
          form={form}
          initialValues={{
            type: "STANDARD",
            deliveryCostCurrency: "USD",
            isHazmat: false,
            deliveryCostAmount: 0,
            originLocationLatitude: 10.762622,
            originLocationLongitude: 106.660172,
            destinationLocationLatitude: 16.0544,
            destinationLocationLongitude: 108.2022,
          }}
        >
          <LoadRoutePricingPanel form={form} />
        </Form>
      );
    }

    renderWithQuery(<Harness />);

    await waitFor(() => {
      // 100 miles ≈ 160.93 km (160.934 m)
      expect(screen.getByText(/160,9 km/)).toBeInTheDocument();
      expect(screen.getByText(/160\.934 m/)).toBeInTheDocument();
      // Select "Loại đơn hàng / Gói dịch vụ" hiển thị luôn giá ước tính
      expect(screen.getByText(/Tiêu chuẩn \(Standard\) — 286,40 USD/)).toBeInTheDocument();
    });

    const standardCost = Number(capturedForm!.getFieldValue("deliveryCostAmount"));
    expect(standardCost).toBeGreaterThan(200);
    expect(capturedForm!.getFieldValue("distance")).toBe(100);

    // Đổi sang gói Hỏa tốc (EXPEDITED) từ Section 1 -> giá cước phải tăng tương ứng
    capturedForm!.setFieldValue("type", "EXPEDITED");

    await waitFor(() => {
      const expeditedCost = Number(capturedForm!.getFieldValue("deliveryCostAmount"));
      expect(expeditedCost).toBeGreaterThan(standardCost);
    });

    // Bấm chọn trực tiếp thẻ gói Hàng lạnh (REEFER) -> tự đồng bộ ngược lại `type` và cập nhật giá cước
    fireEvent.click(screen.getByTestId("pricing-package-card-REEFER"));

    await waitFor(() => {
      expect(capturedForm!.getFieldValue("type")).toBe("REEFER");
      const reeferCost = Number(capturedForm!.getFieldValue("deliveryCostAmount"));
      expect(reeferCost).toBeGreaterThan(standardCost);
    });
  });
});
