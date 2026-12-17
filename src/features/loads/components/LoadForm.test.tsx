import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Form, type FormInstance } from "antd";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { LoadForm } from "@/features/loads/components/LoadForm";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const renderWithQuery = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);

vi.mock("@/components/EntityPicker", () => ({
  EntityPicker: ({
    resource,
    value,
    onChange,
  }: {
    resource: string;
    value?: string;
    onChange?: (next: string) => void;
  }) => (
    <input
      data-testid={`picker-${resource}`}
      value={value ?? ""}
      onChange={(event) => onChange?.(event.target.value)}
    />
  ),
}));

function Harness() {
  const [form] = Form.useForm();
  return <LoadForm form={form} />;
}

describe("LoadForm container", () => {
  it("giải thích tính năng chưa khả dụng và không gọi resource container", () => {
    renderWithQuery(<Harness />);
    expect(screen.getByText(/Backend chưa cung cấp API danh sách container/)).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Container gắn kèm" })).toBeDisabled();
    expect(screen.queryByTestId("picker-containers")).not.toBeInTheDocument();
  });

  it("không gọi handler submit của Refine hoặc gửi form khi thiếu trường bắt buộc", async () => {
    const onFinish = vi.fn();
    const onClick = vi.fn();
    function InvalidForm() {
      const [form] = Form.useForm();
      return <LoadForm form={form} onFinish={onFinish} saveButtonProps={{ onClick, children: "Thêm mới" }} />;
    }
    renderWithQuery(<InvalidForm />);
    fireEvent.click(screen.getByRole("button", { name: "Thêm mới" }));
    await waitFor(() => expect(screen.getAllByText(/Vui lòng/).length).toBeGreaterThan(0));
    expect(onClick).not.toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("không tự điền sẵn cự ly hoặc toạ độ bằng 0 khi tạo đơn", () => {
    renderWithQuery(<Harness />);

    expect(screen.getByPlaceholderText("0.0")).toHaveValue("");
    for (const input of screen.getAllByPlaceholderText("0.000000")) {
      expect(input).toHaveValue("");
    }
  });

  it("tự động tính cự ly và cước phí khi chỉ nhập 2 địa chỉ mà không cần nhập tay", async () => {
    const onFinish = vi.fn();
    function AutoPricingForm() {
      const [form] = Form.useForm();
      return (
        <LoadForm
          form={form}
          onFinish={onFinish}
          saveButtonProps={{ children: "Tạo đơn hàng" }}
        />
      );
    }

    renderWithQuery(<AutoPricingForm />);

    // Mặc định 2 ô cước phí & cự ly ở trạng thái readOnly (tự động tính)
    expect(screen.getByPlaceholderText("0.00")).toHaveAttribute("readonly");
    expect(screen.getByPlaceholderText("0.0")).toHaveAttribute("readonly");

    fireEvent.change(
      screen.getByPlaceholderText("Ví dụ: Đơn chuyển hàng điện tử Dallas → Austin"),
      { target: { value: "Đơn tự tính HCM - Đà Nẵng" } },
    );
    fireEvent.change(screen.getByTestId("picker-customers"), {
      target: { value: "11111111-1111-1111-1111-111111111111" },
    });

    const line1Inputs = screen.getAllByPlaceholderText("Ví dụ: 123 Main Street");
    const cityInputs = screen.getAllByPlaceholderText("Ví dụ: Dallas");
    const stateInputs = screen.getAllByPlaceholderText("Ví dụ: TX");
    const zipInputs = screen.getAllByPlaceholderText("Ví dụ: 75001");

    // Nhập 2 địa chỉ Việt Nam mà KHÔNG chạm vào ô cự ly hay cước phí
    fireEvent.change(line1Inputs[0], { target: { value: "25 Nguyễn Văn Linh" } });
    fireEvent.change(cityInputs[0], { target: { value: "Hồ Chí Minh" } });
    fireEvent.change(stateInputs[0], { target: { value: "Hồ Chí Minh" } });
    fireEvent.change(zipInputs[0], { target: { value: "700000" } });

    fireEvent.change(line1Inputs[1], { target: { value: "100 Bạch Đằng" } });
    fireEvent.change(cityInputs[1], { target: { value: "Đà Nẵng" } });
    fireEvent.change(stateInputs[1], { target: { value: "Đà Nẵng" } });
    fireEvent.change(zipInputs[1], { target: { value: "550000" } });

    // Đợi hệ thống tự phân giải tọa độ + tự điền cự ly và cước phí
    await waitFor(() => {
      expect(Number((screen.getByPlaceholderText("0.0") as HTMLInputElement).value)).toBeGreaterThan(0);
      expect(Number((screen.getByPlaceholderText("0.00") as HTMLInputElement).value)).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: "Thêm mới" }));

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    const submitted = onFinish.mock.calls[0][0] as Record<string, unknown>;
    expect(Number(submitted.distance)).toBeGreaterThan(0);
    expect(Number(submitted.deliveryCostAmount)).toBeGreaterThan(0);
  });

  it("cho phép mở sửa tay cự ly, cước phí và nhận đúng giá trị trọng lượng, thể tích", async () => {
    const onFinish = vi.fn();
    function ValidForm() {
      const [form] = Form.useForm();
      return (
        <LoadForm
          form={form}
          onFinish={onFinish}
          saveButtonProps={{ children: "Tạo đơn hàng" }}
        />
      );
    }

    renderWithQuery(<ValidForm />);

    fireEvent.change(
      screen.getByPlaceholderText("Ví dụ: Đơn chuyển hàng điện tử Dallas → Austin"),
      { target: { value: "Đơn HCM - Đà Nẵng" } },
    );
    fireEvent.change(screen.getByTestId("picker-customers"), {
      target: { value: "11111111-1111-1111-1111-111111111111" },
    });

    const line1Inputs = screen.getAllByPlaceholderText("Ví dụ: 123 Main Street");
    const cityInputs = screen.getAllByPlaceholderText("Ví dụ: Dallas");
    const stateInputs = screen.getAllByPlaceholderText("Ví dụ: TX");
    const zipInputs = screen.getAllByPlaceholderText("Ví dụ: 75001");

    fireEvent.change(line1Inputs[0], { target: { value: "25 Nguyễn Văn Linh" } });
    fireEvent.change(cityInputs[0], { target: { value: "Hồ Chí Minh" } });
    fireEvent.change(stateInputs[0], { target: { value: "Hồ Chí Minh" } });
    fireEvent.change(zipInputs[0], { target: { value: "700000" } });

    fireEvent.change(line1Inputs[1], { target: { value: "100 Bạch Đằng" } });
    fireEvent.change(cityInputs[1], { target: { value: "Đà Nẵng" } });
    fireEvent.change(stateInputs[1], { target: { value: "Đà Nẵng" } });
    fireEvent.change(zipInputs[1], { target: { value: "550000" } });

    fireEvent.click(screen.getByRole("button", { name: "Sửa tay" }));

    const optionalInputs = screen.getAllByPlaceholderText("Tùy chọn");
    fireEvent.change(optionalInputs[0], { target: { value: "1200" } });
    fireEvent.change(optionalInputs[1], { target: { value: "450" } });
    fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "1850" } });
    fireEvent.change(screen.getByPlaceholderText("0.0"), { target: { value: "599.5" } });

    fireEvent.click(screen.getByRole("button", { name: "Thêm mới" }));

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Đơn HCM - Đà Nẵng",
        customerId: "11111111-1111-1111-1111-111111111111",
        weightLbs: 1200,
        volumeCuft: 450,
        deliveryCostAmount: 1850,
        distance: 599.5,
      }),
    );
  });

  it("không báo lỗi lớn hơn 0 khi nhập trọng lượng và thể tích dương rồi blur", async () => {
    const captured: { form?: FormInstance } = {};
    function CargoForm({ onReady }: { onReady: (form: FormInstance) => void }) {
      const [form] = Form.useForm();
      useEffect(() => {
        onReady(form);
      }, [form, onReady]);
      return <LoadForm form={form} />;
    }

    renderWithQuery(
      <CargoForm
        onReady={(form) => {
          captured.form = form;
        }}
      />,
    );

    await waitFor(() => expect(captured.form).toBeDefined());

    const [weightInput, volumeInput] = screen.getAllByPlaceholderText("Tùy chọn");
    fireEvent.change(weightInput, { target: { value: "0.5" } });
    fireEvent.blur(weightInput);
    fireEvent.change(volumeInput, { target: { value: "450" } });
    fireEvent.blur(volumeInput);

    await expect(captured.form!.validateFields(["weightLbs", "volumeCuft"])).resolves.toEqual({
      weightLbs: 0.5,
      volumeCuft: 450,
    });
    expect(screen.queryByText("Trọng lượng phải lớn hơn 0")).not.toBeInTheDocument();
    expect(screen.queryByText("Thể tích phải lớn hơn 0")).not.toBeInTheDocument();

    // Xóa trống lại vẫn hợp lệ vì 2 trường này là tùy chọn
    fireEvent.change(weightInput, { target: { value: "" } });
    fireEvent.blur(weightInput);
    await expect(captured.form!.validateFields(["weightLbs"])).resolves.toEqual({
      weightLbs: null,
    });
    expect(screen.queryByText("Trọng lượng phải lớn hơn 0")).not.toBeInTheDocument();
  });
});

describe("LoadForm — BUG-01 ô nhập số gắn đúng vào form", () => {
  const holder: { form?: FormInstance } = {};
  function RefHarness() {
    const [form] = Form.useForm();
    useEffect(() => {
      holder.form = form;
    }, [form]);
    return <LoadForm form={form} />;
  }

  const inputOf = (label: string): HTMLInputElement => {
    const item = screen.getAllByText(label)[0].closest(".ant-form-item");
    const input = item?.querySelector("input");
    if (!input) throw new Error(`Không tìm thấy ô nhập của "${label}"`);
    return input as HTMLInputElement;
  };

  it.each([
    ["Cự ly vận chuyển", "distance"],
    ["Trọng lượng hàng", "weightLbs"],
    ["Thể tích hàng", "volumeCuft"],
    ["Cước phí vận chuyển", "deliveryCostAmount"],
  ])("gõ số vào '%s' thì form nhận kiểu number", (label, field) => {
    renderWithQuery(<RefHarness />);
    // Cự ly và cước phí chỉ đọc cho tới khi bật "Sửa tay"
    fireEvent.click(screen.getAllByRole("button", { name: "Sửa tay" })[0]);
    fireEvent.change(inputOf(label), { target: { value: "12.5" } });
    expect(holder.form?.getFieldValue(field)).toBe(12.5);
  });

  it("setFieldsValue hiện lên ô cự ly (tự điền và trang sửa)", async () => {
    renderWithQuery(<RefHarness />);
    holder.form?.setFieldsValue({ distance: 99.9 });
    await waitFor(() => expect(inputOf("Cự ly vận chuyển").value).toBe("99.9"));
  });

  it("label trỏ đúng tới ô nhập", () => {
    renderWithQuery(<RefHarness />);
    expect(screen.getByLabelText(/Cự ly vận chuyển/).tagName).toBe("INPUT");
  });
});
