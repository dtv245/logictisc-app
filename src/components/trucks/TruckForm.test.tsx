import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Form } from "antd";
import { TruckForm } from "@/components/trucks/TruckForm";

vi.mock("@/components/forms/EntityPicker", () => ({
  EntityPicker: ({ placeholder }: { placeholder?: string }) => (
    <div data-testid="mock-entity-picker">{placeholder ?? "EntityPicker"}</div>
  ),
}));

interface HarnessProps {
  initialValues?: Record<string, unknown>;
  isEdit?: boolean;
  onCancel?: () => void;
  onFinish?: (values: Record<string, unknown>) => void;
}

const TruckHarness = ({ initialValues, isEdit = false, onCancel, onFinish }: HarnessProps) => {
  const [form] = Form.useForm();
  return (
    <TruckForm
      form={form}
      initialValues={initialValues}
      isEdit={isEdit}
      onCancel={onCancel}
      onFinish={onFinish}
    />
  );
};

describe("TruckForm — Tuân thủ quy tắc trang riêng, 2 cột", () => {
  it("hiển thị 3 Card sections cho thông số, tài xế và an toàn", () => {
    render(<TruckHarness />);

    expect(screen.getByText("Thông số & Định danh phương tiện")).toBeInTheDocument();
    expect(screen.getByText("Phân công tài xế phụ trách")).toBeInTheDocument();
    expect(screen.getByText("Tiêu chuẩn an toàn & Chứng chỉ ADR")).toBeInTheDocument();

    expect(screen.getByLabelText(/Số hiệu xe/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Tải trọng xe/i)).toBeInTheDocument();
  });

  it("chỉ hiển thị ô nhập chi tiết ADR khi bật công tắc chứng chỉ ADR", () => {
    render(<TruckHarness />);

    // Mặc định không hiện phân lớp ADR
    expect(screen.queryByLabelText(/Phân lớp ADR/i)).not.toBeInTheDocument();

    // Bật công tắc chứng chỉ ADR (switch thứ 2 trong form)
    const switches = screen.getAllByRole("switch");
    const adrSwitch = switches[1]; // adrEquipmentIsAdrCertified
    fireEvent.click(adrSwitch);

    // Khi bật thì hiện ô nhập phân lớp ADR và số biển cam
    expect(screen.getByPlaceholderText("Ví dụ: 3, 4.1, 8")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/33\/1203/i)).toBeInTheDocument();
  });

  it("thanh thao tác dính đáy có 1 nút primary và nút Hủy tách biệt", () => {
    const handleCancel = vi.fn();
    render(<TruckHarness onCancel={handleCancel} />);

    const saveButton = screen.getByRole("button", { name: "Tạo xe tải" });
    expect(saveButton).toHaveClass("ant-btn-primary");

    const cancelButton = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelButton);
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });

  it("gửi nguyên số kg đã nhập và để xe mới ở trạng thái sẵn sàng", async () => {
    const onFinish = vi.fn();
    render(<TruckHarness onFinish={onFinish} />);

    expect(screen.queryByLabelText(/Trạng thái vận hành/i)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Số hiệu xe/i), { target: { value: "TRK-01" } });
    const capacity = screen.getByLabelText(/Tải trọng xe/i);
    fireEvent.change(capacity, { target: { value: "15000" } });
    expect(capacity).toHaveValue("15.000");
    fireEvent.click(screen.getByRole("button", { name: "Tạo xe tải" }));

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toMatchObject({ status: "AVAILABLE", vehicleCapacity: 15000 });
  });

  it("khi sửa thì hiện đúng trạng thái và tải trọng backend trả về", () => {
    render(<TruckHarness initialValues={{ status: "IN_USE", vehicleCapacity: 20000 }} isEdit />);

    expect(screen.getByText("Đang vận hành")).toBeInTheDocument();
    expect(screen.getByLabelText(/Tải trọng xe/i)).toHaveValue("20.000");
    expect(screen.getByText("kg")).toBeInTheDocument();
  });
});
