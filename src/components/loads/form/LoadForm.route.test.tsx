import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { Form } from "antd";
import { LoadForm } from "@/components/loads/form/LoadForm";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const renderWithQuery = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);

// Mock EntityPicker
vi.mock("@/components/forms/EntityPicker", () => ({
  EntityPicker: ({ placeholder }: { placeholder?: string }) => (
    <div data-testid="mock-entity-picker">{placeholder ?? "EntityPicker"}</div>
  ),
}));

vi.mock("@/hooks/loads/useLoadQuote", () => ({
  useLoadQuote: () => ({ status: "incomplete", quote: null, previousQuote: null, missing: ["customer"], error: null, retry: vi.fn() }),
}));
vi.mock("@/components/loads/LoadCustomerCard", () => ({ LoadCustomerCard: () => null }));
vi.mock("@/components/loads/form/LoadReviewSummary", () => ({ LoadReviewSummary: () => null }));
vi.mock("@refinedev/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@refinedev/core")>()),
  useCan: () => ({ data: { can: false } }),
}));

// Mock react-i18next
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue?: string) => defaultValue ?? key,
    i18n: { language: "vi" },
  }),
}));

const Harness = ({ isEdit = false, onCancel }: { isEdit?: boolean; onCancel?: () => void }) => {
  const [form] = Form.useForm();
  return (
    <LoadForm
      form={form}
      isEdit={isEdit}
      onCancel={onCancel}
      saveButtonProps={{ children: isEdit ? "Lưu thay đổi" : "Tạo đơn hàng" }}
    />
  );
};

describe("LoadForm — Tuân thủ bộ quy tắc giao diện", () => {
  it("trang tạo là wizard 3 bước gom đủ các nhóm nghiệp vụ", () => {
    renderWithQuery(<Harness />);

    for (const step of ["Thông tin vận chuyển", "Hàng hóa", "Cước & xác nhận"]) {
      expect(screen.getAllByText(step).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("Khách hàng").length).toBeGreaterThan(0);
    expect(screen.getByText("Điểm lấy hàng")).toBeInTheDocument();
    expect(screen.getByText("Điểm giao hàng")).toBeInTheDocument();
    expect(screen.getByText("Cước vận chuyển")).toBeInTheDocument();
    expect(screen.getByText("Điều phối viên & nguồn đơn (tùy chọn)")).toBeInTheDocument();
  });

  it("chỉ hiển thị ô nhập Hazmat khi bật công tắc hàng nguy hiểm", () => {
    renderWithQuery(<Harness isEdit />);

    // Mặc định Hazmat class và UN number không hiện diện
    expect(screen.queryByLabelText("Loại hàng nguy hiểm")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Mã UN")).not.toBeInTheDocument();

    // Bật công tắc hàng nguy hiểm
    const hazmatSwitch = screen.getByRole("switch");
    expect(hazmatSwitch).toBeInTheDocument();
    fireEvent.click(hazmatSwitch);

    // Khi bật thì hiển thị ô nhập class và UN number
    expect(screen.getByPlaceholderText("Ví dụ: 3 (chất lỏng dễ cháy)")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Ví dụ: UN1203")).toBeInTheDocument();
  });

  it("tái sử dụng AddressFields cho cả điểm lấy hàng và điểm giao hàng", () => {
    renderWithQuery(<Harness />);

    const addressInputs = screen.getAllByPlaceholderText("Ví dụ: 12 Nguyễn Huệ");
    expect(addressInputs).toHaveLength(2); // 1 cho origin, 1 cho destination

    const cityInputs = screen.getAllByPlaceholderText("Ví dụ: Quận 1");
    expect(cityInputs).toHaveLength(2);
  });

  it("thanh thao tác dính đáy có 1 nút primary và nút Hủy tách biệt", () => {
    const handleCancel = vi.fn();
    renderWithQuery(<Harness isEdit={true} onCancel={handleCancel} />);

    const createButton = screen.getByRole("button", { name: "Lưu thay đổi" });
    expect(createButton).toHaveClass("ant-btn-primary");

    const cancelButton = screen.getByRole("button", { name: "Hủy" });
    expect(cancelButton).toBeInTheDocument();

    fireEvent.click(cancelButton);
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });
});
