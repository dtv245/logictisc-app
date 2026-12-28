import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Button, Form } from "antd";
import { describe, expect, it, vi } from "vitest";
import { AddressFields } from "@/components/forms/AddressFields";

describe("địa chỉ bắt buộc", () => {
  it("từ chối chuỗi chỉ có khoảng trắng ở cả điểm lấy và giao", async () => {
    const onFinish = vi.fn();
    render(<Form onFinish={onFinish} validateTrigger="onBlur">
      <AddressFields prefix="originAddress" includeCoordinates={false} />
      <AddressFields prefix="destinationAddress" includeCoordinates={false} />
      <Button htmlType="submit">Lưu</Button>
    </Form>);
    const addresses = screen.getAllByPlaceholderText("Ví dụ: 12 Nguyễn Huệ");
    addresses.forEach((input) => { fireEvent.change(input, { target: { value: "     " } }); fireEvent.blur(input); });
    await waitFor(() => expect(screen.getAllByText("Vui lòng nhập địa chỉ")).toHaveLength(2));
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(onFinish).not.toHaveBeenCalled());
  });

  it("cho phép gửi form khi chỉ nhập địa chỉ mà không nhập tọa độ GPS", async () => {
    const onFinish = vi.fn();
    render(
      <Form onFinish={onFinish}>
        <AddressFields
          prefix="originAddress"
          coordinatePrefix="originLocation"
          includeCoordinates={true}
        />
        <Button htmlType="submit">Lưu</Button>
      </Form>,
    );

    fireEvent.change(screen.getByPlaceholderText("Ví dụ: 12 Nguyễn Huệ"), {
      target: { value: "25 Nguyễn Văn Linh" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ví dụ: Phường Bến Nghé, Thủ Đức"), {
      target: { value: "Hồ Chí Minh" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ví dụ: Hồ Chí Minh"), {
      target: { value: "Hồ Chí Minh" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ví dụ: 700000"), {
      target: { value: "700000" },
    });
    fireEvent.change(screen.getByPlaceholderText("Ví dụ: Việt Nam"), {
      target: { value: "Việt Nam" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
  });

  it("tự lọc chéo giữa Quốc gia, Bang/Tỉnh, Thành phố, Mã bưu chính và điền tọa độ GPS", async () => {
    let formApi: ReturnType<typeof Form.useForm>[0] | null = null;
    function CascadingHarness() {
      const [form] = Form.useForm();
      formApi = form;
      return (
        <Form form={form}>
          <AddressFields
            prefix="originAddress"
            coordinatePrefix="originLocation"
            includeCoordinates={true}
          />
        </Form>
      );
    }

    render(<CascadingHarness />);

    const countryInput = screen.getByPlaceholderText("Ví dụ: Việt Nam");
    fireEvent.mouseDown(countryInput);
    fireEvent.change(countryInput, { target: { value: "Việt Nam" } });
    const vnOptions = await screen.findAllByText(/Việt Nam \(VN\)/);
    fireEvent.click(vnOptions[vnOptions.length - 1]);

    const stateInput = screen.getByPlaceholderText("Ví dụ: Hồ Chí Minh");
    fireEvent.mouseDown(stateInput);
    fireEvent.change(stateInput, { target: { value: "Hồ Chí Minh" } });
    const hcmOptions = await screen.findAllByText("Hồ Chí Minh");
    fireEvent.click(hcmOptions[hcmOptions.length - 1]);

    await waitFor(() => {
      expect(formApi!.getFieldValue("originAddressState")).toBe("Hồ Chí Minh");
      expect(formApi!.getFieldValue("originAddressZipCode")).toBe("700000");
      expect(formApi!.getFieldValue("originLocationLatitude")).toBeTypeOf("number");
      expect(formApi!.getFieldValue("originLocationLongitude")).toBeTypeOf("number");
    });
  });

  it("tọa độ phải nhập đủ cặp, và khối thu gọn mở ra để thấy lỗi", async () => {
    const onFinish = vi.fn();
    render(
      <Form initialValues={{ latitude: 10.77 }} onFinish={onFinish}>
        <AddressFields coordinatePrefix="" prefix="address" required={false} />
        <Button htmlType="submit">Lưu</Button>
      </Form>,
    );
    const panel = screen.getByRole("button", { name: /Tọa độ GPS/ });
    expect(panel).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(await screen.findByText("Vui lòng nhập kinh độ")).toBeInTheDocument();
    expect(panel).toHaveAttribute("aria-expanded", "true");
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("L-10: gõ vào ô địa chỉ không tự chọn sẵn gợi ý đầu tiên khi nhấn Tab", async () => {
    render(
      <Form>
        <AddressFields includeCoordinates={false} prefix="originAddress" />
      </Form>,
    );

    const countryInput = screen.getByPlaceholderText("Ví dụ: Việt Nam");
    fireEvent.mouseDown(countryInput);
    fireEvent.change(countryInput, { target: { value: "Việt Nam" } });
    const vnOptions = await screen.findAllByText(/Việt Nam \(VN\)/);
    fireEvent.click(vnOptions[vnOptions.length - 1]);

    const stateInput = screen.getByPlaceholderText("Ví dụ: Hồ Chí Minh");
    fireEvent.mouseDown(stateInput);
    fireEvent.change(stateInput, { target: { value: "Hà" } });
    const matches = await screen.findAllByText(/^Hà /);
    expect(matches.length).toBeGreaterThan(0);

    // Chờ effect setTimeout của rc-select rồi nhấn Tab: chữ đã gõ phải giữ nguyên, không bị đổi thành "Hà Giang".
    await new Promise((resolve) => setTimeout(resolve, 20));
    const tabEvent = new KeyboardEvent("keydown", { key: "Tab", code: "Tab", keyCode: 9, which: 9, bubbles: true, cancelable: true });
    stateInput.dispatchEvent(tabEvent);
    fireEvent.blur(stateInput);
    expect(tabEvent.defaultPrevented).toBe(false);
    expect(stateInput).toHaveValue("Hà");
  });
});
