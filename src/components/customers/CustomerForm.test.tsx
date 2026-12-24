import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Form } from "antd";
import { describe, expect, it, vi } from "vitest";

import { CustomerForm } from "@/components/customers/CustomerForm";
import type { EntityFormProps } from "@/types/crud/entityForm.types";

const CustomerHarness = (props: Omit<EntityFormProps, "form">) => {
  const [form] = Form.useForm();
  return <CustomerForm form={form} {...props} />;
};

const saveButton = (name: string) => screen.getByRole("button", { name });

describe("CustomerForm", () => {
  it("khách hàng mới mặc định đang hoạt động và dùng VND, không hiện ô trạng thái", async () => {
    const onFinish = vi.fn();
    render(<CustomerHarness onFinish={onFinish} />);

    expect(screen.queryByText("Trạng thái hợp tác")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Tên khách hàng/), { target: { value: "Công ty Minh Phát" } });
    fireEvent.change(screen.getByLabelText("Mã khách hàng"), { target: { value: "minh phat" } });
    fireEvent.change(screen.getByLabelText("Thời hạn thanh toán"), { target: { value: "30" } });
    fireEvent.submit(document.querySelector("form")!);

    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({
      name: "Công ty Minh Phát",
      code: "MINHPHAT",
      status: "ACTIVE",
      defaultCurrency: "VND",
      paymentTermsDays: 30,
      isVatExempt: false,
    });
  });

  it("trang sửa tô đúng trạng thái backend trả về và không tự điền tiền tệ còn trống", async () => {
    const onFinish = vi.fn();
    render(<CustomerHarness initialValues={{ name: "Minh Phát", status: "INACTIVE" }} isEdit onFinish={onFinish} />);

    const status = screen.getByRole("radiogroup");
    expect(within(status).getByText("Ngừng hoạt động").closest(".ant-segmented-item"))
      .toHaveClass("ant-segmented-item-selected");

    fireEvent.click(within(status).getByText("Đang hoạt động"));
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ status: "ACTIVE" });
    expect(onFinish.mock.calls[0]?.[0].defaultCurrency).toBeUndefined();
  });

  it("trang riêng có thanh lưu với nhãn đúng việc, popup thì không", () => {
    const { rerender } = render(<CustomerHarness />);
    expect(saveButton("Tạo khách hàng")).toBeInTheDocument();

    rerender(<CustomerHarness isEdit />);
    expect(saveButton("Lưu thay đổi")).toBeInTheDocument();

    rerender(<CustomerHarness isModal />);
    expect(screen.queryByRole("button", { name: "Tạo khách hàng" })).not.toBeInTheDocument();
  });
});
