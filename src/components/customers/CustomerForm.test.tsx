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

    expect(screen.queryByText("Trạng thái")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Tên khách hàng/), { target: { value: "Công ty Minh Phát" } });
    fireEvent.change(screen.getByLabelText("Mã khách"), { target: { value: "minh phat" } });
    fireEvent.change(screen.getByLabelText("Hạn trả"), { target: { value: "30" } });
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
    expect(saveButton("Thêm khách hàng")).toBeInTheDocument();

    rerender(<CustomerHarness isEdit />);
    expect(saveButton("Lưu thay đổi")).toBeInTheDocument();

    rerender(<CustomerHarness isModal />);
    expect(screen.queryByRole("button", { name: "Thêm khách hàng" })).not.toBeInTheDocument();
  });

  it("L-14: chặn số điện thoại và mã số thuế Việt Nam sai định dạng", async () => {
    const onFinish = vi.fn();
    render(<CustomerHarness onFinish={onFinish} />);

    fireEvent.change(screen.getByLabelText(/Tên khách hàng/), { target: { value: "Minh Long" } });
    fireEvent.change(screen.getByLabelText("Điện thoại"), { target: { value: "abc phone" } });
    fireEvent.change(screen.getByLabelText("Mã số thuế"), { target: { value: "abc" } });
    fireEvent.submit(document.querySelector("form")!);

    expect(await screen.findByText(/8 đến 15 chữ số/)).toBeInTheDocument();
    expect(await screen.findByText(/10 số, 12 số/)).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Điện thoại"), { target: { value: "0901 234 567" } });
    fireEvent.change(screen.getByLabelText("Mã số thuế"), { target: { value: "0312345678-001" } });
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
  });
});
