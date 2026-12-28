import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Form } from "antd";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { I18nextProvider } from "react-i18next";
import type { i18n as I18nInstance } from "i18next";

import { TruckForm } from "@/components/trucks/TruckForm";
import { initializeAppI18n } from "@/locales";

vi.mock("@/components/forms/EntityPicker", () => ({
  EntityPicker: ({ placeholder }: { placeholder?: string }) => (
    <div data-testid="mock-entity-picker">{placeholder}</div>
  ),
}));

interface HarnessProps {
  initialValues?: Record<string, unknown>;
  isEdit?: boolean;
  onCancel?: () => void;
  onFinish?: (values: Record<string, unknown>) => void;
}

let i18n: I18nInstance;
beforeAll(async () => {
  i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "vi" });
});

const TruckHarness = (props: HarnessProps) => {
  const [form] = Form.useForm();
  return (
    <I18nextProvider i18n={i18n}>
      <TruckForm {...props} form={form} />
    </I18nextProvider>
  );
};

describe("TruckForm", () => {
  it("chia thành ba nhóm: xe, tài xế và hàng nguy hiểm", () => {
    render(<TruckHarness />);

    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["Xe", "Tài xế", "Hàng nguy hiểm"]);
    expect(screen.getByLabelText("Số hiệu xe")).toBeInTheDocument();
    expect(screen.getByLabelText("Tải trọng")).toBeInTheDocument();
    expect(screen.getAllByTestId("mock-entity-picker")).toHaveLength(2);
  });

  it("chỉ hỏi nhóm hàng và số biển cam khi xe được phép chở hàng nguy hiểm", () => {
    render(<TruckHarness />);
    expect(screen.queryByLabelText("Nhóm hàng được chở")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("switch", { name: "Được phép chở hàng nguy hiểm (ADR)" }));

    expect(screen.getByLabelText("Nhóm hàng được chở")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Ví dụ: 33/1203")).toBeInTheDocument();
  });

  it("thanh dưới cùng có một nút chính và nút Hủy tách riêng", () => {
    const handleCancel = vi.fn();
    render(<TruckHarness onCancel={handleCancel} />);

    expect(screen.getByRole("button", { name: "Thêm xe" })).toHaveClass("ant-btn-primary");
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }));
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });

  it("gửi nguyên số kg đã nhập, số khung viết hoa và để xe mới ở tình trạng sẵn sàng", async () => {
    const onFinish = vi.fn();
    render(<TruckHarness onFinish={onFinish} />);

    expect(screen.queryByLabelText("Tình trạng")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Số hiệu xe"), { target: { value: "TRK-01" } });
    fireEvent.change(screen.getByLabelText("Số khung"), { target: { value: "rlhfg8jm7h1002904" } });
    const capacity = screen.getByLabelText("Tải trọng");
    fireEvent.change(capacity, { target: { value: "15000" } });
    expect(capacity).toHaveValue("15.000");
    fireEvent.click(screen.getByRole("button", { name: "Thêm xe" }));

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toMatchObject({ status: "AVAILABLE", vehicleCapacity: 15000, vin: "RLHFG8JM7H1002904" });
  });

  it("chưa nhập tải trọng thì không gửi, vì xe thiếu tải trọng không xếp hàng được", async () => {
    const onFinish = vi.fn();
    render(<TruckHarness onFinish={onFinish} />);

    fireEvent.change(screen.getByLabelText("Số hiệu xe"), { target: { value: "TRK-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm xe" }));

    expect(await screen.findByText("Nhập tải trọng")).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("khi sửa thì hiện đúng tình trạng và tải trọng backend trả về", () => {
    render(<TruckHarness initialValues={{ status: "IN_USE", vehicleCapacity: 20000 }} isEdit />);

    expect(screen.getByText("Đang chạy")).toBeInTheDocument();
    expect(screen.getByLabelText("Tải trọng")).toHaveValue("20.000");
    expect(screen.getByRole("button", { name: "Lưu thay đổi" })).toBeInTheDocument();
  });

  it("L-14: năm sản xuất 1800 không bị đổi ngầm sang 1990, tải trọng 0 kg bị chặn, VIN ngắn chỉ cảnh báo", async () => {
    const onFinish = vi.fn();
    render(<TruckHarness onFinish={onFinish} />);

    fireEvent.change(screen.getByLabelText("Số hiệu xe"), { target: { value: "TRK-99" } });
    fireEvent.change(screen.getByLabelText("Tải trọng"), { target: { value: "0" } });
    const yearInput = screen.getByLabelText("Năm sản xuất");
    fireEvent.change(yearInput, { target: { value: "1800" } });
    fireEvent.blur(yearInput);
    expect(yearInput).toHaveValue("1.800");

    fireEvent.change(screen.getByLabelText("Số khung"), { target: { value: "SHORT" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm xe" }));

    expect(await screen.findByText(/lớn hơn 0/i)).toBeInTheDocument();
    expect(await screen.findByText(/1990/)).toBeInTheDocument();
    expect(await screen.findByText(/17 ký tự/)).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();

    // Sửa tải trọng và năm hợp lệ, giữ nguyên VIN ngắn: vẫn cho lưu vì VIN chỉ warningOnly.
    fireEvent.change(screen.getByLabelText("Tải trọng"), { target: { value: "5000" } });
    fireEvent.change(yearInput, { target: { value: "2024" } });
    fireEvent.click(screen.getByRole("button", { name: "Thêm xe" }));

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toMatchObject({ vehicleCapacity: 5000, vin: "SHORT", year: 2024 });
  });
});
