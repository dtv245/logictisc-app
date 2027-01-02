import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Form } from "antd";
import { describe, expect, it, vi } from "vitest";

import { DriverForm } from "@/components/drivers/DriverForm";
import { fillField, renderWithRefine } from "@/tests/fixtures/renderWithRefine";

const record = {
  id: "drv-1",
  firstName: "Trần",
  lastName: "Bình",
  email: "binh.tran@company.com",
  joinedDate: "2024-05-01T00:00:00",
  status: "ON_LEAVE",
  salaryType: "PER_MILE",
  salaryAmount: 4828.03,
  salaryCurrency: "VND",
  addressCity: "Hà Nội",
};

const EditHarness = ({ onFinish }: { onFinish: (values: Record<string, unknown>) => void }) => {
  const [form] = Form.useForm();
  return (
    <DriverForm
      form={form}
      initialValues={record}
      onFinish={onFinish}
      saveButtonProps={{ onClick: () => form.submit() }}
    />
  );
};

const save = () => fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

describe("DriverForm khi sửa", () => {
  it("hiện hồ sơ theo cách người dùng đọc: ngày DD/MM/YYYY, trạng thái tiếng Việt, lương theo km", async () => {
    await renderWithRefine(<EditHarness onFinish={vi.fn()} />);

    expect(screen.getByLabelText(/Ngày vào làm/)).toHaveValue("01/05/2024");
    expect(screen.getByText("Nghỉ phép")).toBeInTheDocument();
    expect(await screen.findByLabelText(/Mức lương/)).toHaveValue("3.000");
    expect(screen.getByText("VND/km")).toBeInTheDocument();
    expect(screen.getByLabelText(/Thành phố/i)).toHaveValue("Hà Nội");
  });

  it("lưu mà không đụng tới lương thì tách họ tên theo quy tắc chung và gửi lại đúng số backend đang giữ", async () => {
    const onFinish = vi.fn();
    await renderWithRefine(<EditHarness onFinish={onFinish} />);

    expect(screen.getByLabelText(/Họ và tên/)).toHaveValue("Trần Bình");
    fillField(/Họ và tên/, "Trần Bình An");
    save();
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toMatchObject({
      firstName: "Trần Bình",
      lastName: "An",
      status: "ON_LEAVE",
      salaryAmount: 4828.03,
    });
    expect(onFinish.mock.calls[0][0]).not.toHaveProperty("fullName");
  });

  it("đổi đơn giá theo km thì gửi tiền trên một dặm", async () => {
    const onFinish = vi.fn();
    await renderWithRefine(<EditHarness onFinish={onFinish} />);

    fillField(/Mức lương/, "3500");
    save();
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0].salaryAmount).toBe(5632.7);
  });
});
